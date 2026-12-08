package com.er.erbackend.service;

import com.er.erbackend.DTO.ExtractionDtos.ApproveRequest;
import com.er.erbackend.DTO.ExtractionDtos.ExtractionView;
import com.er.erbackend.DTO.ExtractionDtos.StatusView;
import com.er.erbackend.DTO.LoaItem;
import com.er.erbackend.DTO.ScheduleGRow;
import com.er.erbackend.config.BoqProperties;
import com.er.erbackend.extract_pdf.*;
import com.er.erbackend.repo.BoqDocumentRepository;
import com.er.erbackend.repo.BoqDocumentRepository.Doc;
import com.er.erbackend.repo.LoaRepository;
import com.er.erbackend.repo.ScheduleGRepository;

import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.io.InputStream;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;

@Service
public class BoqExtractionService {

    public enum Kind { LOA, SCHEDULE_G }

    private final BoqDocumentRepository docs;
    private final LoaRepository loa;
    private final ScheduleGRepository sg;
    private final BoqExtractionWorker worker;
    private final ScheduleGExcelImporter excel;
    private final BoqProperties props;

    public BoqExtractionService(BoqDocumentRepository docs, LoaRepository loa, ScheduleGRepository sg,
                                BoqExtractionWorker worker, ScheduleGExcelImporter excel, BoqProperties props) {
        this.docs = docs; this.loa = loa; this.sg = sg; this.worker = worker; this.excel = excel; this.props = props;
    }

    @EventListener(ApplicationReadyEvent.class)
    public void failStaleJobsOnStartup() { docs.failStaleJobs(); }

    public StatusView start(long docId, boolean force, String user) {
        Doc doc = find(docId);
        Kind kind = kindOf(doc);
        String status = doc.extractionStatus();

        // CHANGED: Treat 'COMPLETED' and 'PROCESSING' as the frontend states
        if (!force && ("COMPLETED".equals(status) || "PROCESSING".equals(status)))
            return new StatusView(docId, "COMPLETED".equals(status) ? "EXTRACTED" : "IN_PROGRESS", null);
            
        if (force && "COMPLETED".equals(status))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Approved data cannot be re-extracted");

        if (kind == Kind.SCHEDULE_G) {
            if (!docs.tryStart(docId, force))
                return new StatusView(docId, "IN_PROGRESS", null);
            docs.markExtracted(docId, "Schedule G is not read from the PDF. Use 'Import from Excel' or add the rows manually.");
            return new StatusView(docId, "EXTRACTED", null);
        }

        if (!docs.tryStart(docId, force)) return new StatusView(docId, "IN_PROGRESS", null);
        
        System.out.println(">>> Dispatching worker thread for document " + docId);
        worker.runLoa(docId, user);
        return new StatusView(docId, "IN_PROGRESS", null);
    }

    public ExtractionView view(long docId) {
        Doc doc = find(docId);
        Kind kind = kindOf(doc);
        String dbStatus = doc.extractionStatus() == null ? "PENDING" : doc.extractionStatus();
        
        // MAP DB STATUS TO FRONTEND STATUS
        String frontendStatus = switch (dbStatus) {
            case "PROCESSING" -> "IN_PROGRESS";
            case "COMPLETED" -> "EXTRACTED";
            case "PENDING" -> "NOT_STARTED";
            default -> dbStatus; // "FAILED"
        };

        List<String> messages = doc.extractionNote() == null ? List.of() : Arrays.asList(doc.extractionNote().split("\n"));
        boolean ready = "EXTRACTED".equals(frontendStatus) || "APPROVED".equals(frontendStatus);

        if (kind == Kind.LOA) {
            return new ExtractionView(docId, kind.name(), frontendStatus, doc.extractionError(), doc.extractionNote(), messages,
                    ready ? loa.findHeader(docId) : null,
                    ready ? loa.findSchedules(docId) : List.of(),
                    ready ? loa.findItems(docId) : List.of(), List.of());
        }
        return new ExtractionView(docId, kind.name(), frontendStatus, doc.extractionError(), doc.extractionNote(), messages,
                null, List.of(), List.of(), ready ? sg.findAll(docId) : List.of());
    }

    @Transactional
    public ExtractionView approve(long docId, ApproveRequest req, String user) {
        Doc doc = find(docId);
        Kind kind = kindOf(doc);
        // CHANGED: Check for COMPLETED
        if (!"COMPLETED".equals(doc.extractionStatus()))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Nothing to approve: extraction has not finished");

        if (kind == Kind.LOA) {
            List<LoaItem> items = req.items() == null ? List.of() : req.items();
            if (items.isEmpty()) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "No items to save");
            items.forEach(LoaValidator::recheck);
            loa.replaceItems(docId, doc.projectId(), doc.contractId(), items, user);
        } else {
            List<ScheduleGRow> rows = req.scheduleGRows() == null ? List.of() : req.scheduleGRows();
            if (rows.isEmpty()) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "No rows to save");
            rows.forEach(r -> { r.validationStatus = "OK"; r.validationMessage = null; });
            ScheduleGValidator.validate(rows);
            sg.replaceAll(docId, doc.projectId(), doc.contractId(), rows, user);
        }
        docs.markApproved(docId, user);
        return view(docId);
    }

    @Transactional
    public ExtractionView importScheduleGExcel(long docId, InputStream xlsx, String user) {
        Doc doc = find(docId);
        if (kindOf(doc) != Kind.SCHEDULE_G)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "This document is not a Schedule G");
        // CHANGED: Check for COMPLETED
        if ("COMPLETED".equals(doc.extractionStatus()))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Approved data cannot be replaced");
        try {
            List<ScheduleGRow> rows = excel.read(xlsx);
            if (rows.isEmpty()) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "The sheet has no data rows");
            List<String> msgs = ScheduleGValidator.validate(rows);
            sg.replaceAll(docId, doc.projectId(), doc.contractId(), rows, user);
            docs.markExtracted(docId, rows.size() + " rows imported from Excel"
                    + (msgs.isEmpty() ? "" : "\n" + String.join("\n", msgs)));
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cannot read the Excel file: " + e.getMessage());
        }
        return view(docId);
    }

    private Doc find(long docId) {
        return docs.findById(docId).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Document " + docId + " not found"));
    }

    Kind kindOf(Doc doc) {
        String t = doc.typeName() == null ? "" : doc.typeName().toLowerCase(Locale.ROOT).strip();
        if (contains(props.getScheduleGDocumentTypes(), t)) return Kind.SCHEDULE_G;
        if (contains(props.getLoaDocumentTypes(), t)) return Kind.LOA;
        throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                "Extraction is not supported for document type '" + doc.typeName() + "'");
    }

    private static boolean contains(String csv, String type) {
        return Arrays.stream(csv.split(",")).map(s -> s.strip().toLowerCase(Locale.ROOT)).anyMatch(type::equals);
    }
}