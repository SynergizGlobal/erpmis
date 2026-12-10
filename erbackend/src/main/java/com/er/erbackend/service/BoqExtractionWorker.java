package com.er.erbackend.service;

import com.er.erbackend.DTO.LoaExtraction;
import com.er.erbackend.DTO.ScheduleGRow;
import com.er.erbackend.extract_pdf.*;
import com.er.erbackend.repo.BoqDocumentRepository;
import com.er.erbackend.repo.BoqDocumentRepository.Doc;
import com.er.erbackend.repo.LoaRepository;
import com.er.erbackend.repo.ScheduleGRepository;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class BoqExtractionWorker {

    private static final Logger log = LoggerFactory.getLogger(BoqExtractionWorker.class);

    private final BoqDocumentRepository docs;
    private final LoaRepository loa;
    private final ScheduleGRepository sg;
    private final BoqFileStore files;
    private final PdfDocumentReader reader;

    public BoqExtractionWorker(BoqDocumentRepository docs, LoaRepository loa, ScheduleGRepository sg, BoqFileStore files,
                               PdfDocumentReader reader) {
        this.docs = docs; this.loa = loa; this.sg = sg; this.files = files; this.reader = reader;
    }

    @Async("boqExtractExecutor")
    public void runLoa(long docId, String user) {
        try {
            Doc doc = docs.findById(docId).orElseThrow(() -> new IllegalStateException("Document not found"));
            long t0 = System.currentTimeMillis();

            byte[] pdf = files.load(doc.fileId());
            System.out.println(">>> PDF LOADED SUCCESSFULLY, STARTING LOA OCR... <<<");
            
            PdfDocumentReader.Result read = reader.read(pdf);
            LoaExtraction e = new LoaParser().parse(read.bands(), read.headerText());
            if (e.items.isEmpty())
                throw new IllegalStateException("No BOQ items were found in this PDF.");

            loa.replaceAll(docId, doc.projectId(), doc.contractId(), e, user);

            StringBuilder note = new StringBuilder(read.note());
            note.append("; ").append(e.items.size()).append(" items in ").append(e.schedules.size()).append(" schedules");
            docs.markExtracted(docId, trim(note.toString()));
            log.info("BOQ document {} extracted in {} ms", docId, System.currentTimeMillis() - t0);
        } catch (Throwable ex) {
            log.error("BOQ extraction failed for document {}", docId, ex);
            docs.markFailed(docId, ex.getClass().getSimpleName() + ": " + ex.getMessage());
        }
    }

    @Async("boqExtractExecutor")
    public void runScheduleG(long docId, String user) {
        try {
            Doc doc = docs.findById(docId).orElseThrow(() -> new IllegalStateException("Document not found"));
            long t0 = System.currentTimeMillis();

            byte[] pdf = files.load(doc.fileId());
            System.out.println(">>> PDF LOADED SUCCESSFULLY, STARTING SCHEDULE G OCR... <<<");

            PdfDocumentReader.Result read = reader.read(pdf);
            
            System.out.println(">>> SCHEDULE G OCR COMPLETED. Bands found: " + read.bands().size());

            // 1. Parse the text bands into ScheduleGRow objects
            List<ScheduleGRow> rows = new ScheduleGParser().parse(read.bands());
            
            if (rows.isEmpty())
                throw new IllegalStateException("No Schedule G items were found in this PDF.");

            // 2. Save to database
            sg.replaceAll(docId, doc.projectId(), doc.contractId(), rows, user);

            // 3. Mark as extracted
            docs.markExtracted(docId, read.note() + "; " + rows.size() + " rows extracted");
            log.info("Schedule G document {} extracted in {} ms", docId, System.currentTimeMillis() - t0);
            
        } catch (Throwable ex) {
            log.error("Schedule G extraction failed for document {}", docId, ex);
            docs.markFailed(docId, ex.getClass().getSimpleName() + ": " + ex.getMessage());
        }
    }

    private static String trim(String s) { return s.length() > 3500 ? s.substring(0, 3500) + "…" : s; }
}