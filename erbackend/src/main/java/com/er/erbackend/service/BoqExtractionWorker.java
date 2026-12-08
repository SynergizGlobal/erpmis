package com.er.erbackend.service;

import com.er.erbackend.DTO.LoaExtraction;
import com.er.erbackend.extract_pdf.*;
import com.er.erbackend.repo.BoqDocumentRepository;
import com.er.erbackend.repo.BoqDocumentRepository.Doc;
import com.er.erbackend.repo.LoaRepository;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

/**
 * Runs the slow part (render, OCR, parse, save) on the boqExtractExecutor thread pool.
 * Kept in its own bean so the @Async proxy is used when BoqExtractionService calls it.
 */
@Service
public class BoqExtractionWorker {

    private static final Logger log = LoggerFactory.getLogger(BoqExtractionWorker.class);

    private final BoqDocumentRepository docs;
    private final LoaRepository loa;
    private final BoqFileStore files;
    private final PdfDocumentReader reader;

    public BoqExtractionWorker(BoqDocumentRepository docs, LoaRepository loa, BoqFileStore files,
                               PdfDocumentReader reader) {
        this.docs = docs; this.loa = loa; this.files = files; this.reader = reader;
    }

    @Async("boqExtractExecutor")
    public void runLoa(long docId, String user) {
        try {
            Doc doc = docs.findById(docId).orElseThrow(() -> new IllegalStateException("Document not found"));
            long t0 = System.currentTimeMillis();

            // Restored to use the proper file store
            byte[] pdf = files.load(doc.fileId());

            System.out.println(">>> PDF LOADED SUCCESSFULLY, STARTING OCR... <<<");
            PdfDocumentReader.Result read = reader.read(pdf);
            LoaExtraction e = new LoaParser().parse(read.bands(), read.headerText());
            if (e.items.isEmpty())
                throw new IllegalStateException("No BOQ items were found in this PDF. Check that it is an agreement BOQ.");

            loa.replaceAll(docId, doc.projectId(), doc.contractId(), e, user);

            StringBuilder note = new StringBuilder(read.note());
            note.append("; ").append(e.items.size()).append(" items in ").append(e.schedules.size()).append(" schedules");
            long warn = e.items.stream().filter(i -> !"OK".equals(i.validationStatus)).count();
            if (warn > 0) note.append("; ").append(warn).append(" rows need review");
            for (String m : e.messages) note.append('\n').append(m);
            docs.markExtracted(docId, trim(note.toString()));
            log.info("BOQ document {} extracted in {} ms: {}", docId, System.currentTimeMillis() - t0, read.note());
        } catch (Throwable ex) {                       // never leave a document stuck in IN_PROGRESS
            log.error("BOQ extraction failed for document {}", docId, ex);
            docs.markFailed(docId, ex.getClass().getSimpleName() + ": " + ex.getMessage());
        }
    }

    private static String trim(String s) { return s.length() > 3500 ? s.substring(0, 3500) + "…" : s; }
}