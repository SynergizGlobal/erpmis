package com.swr.swrbackend.dms.controller;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.swr.swrbackend.dms.common.CommonUtil;
import com.swr.swrbackend.dms.dto.DataTableRequest;
import com.swr.swrbackend.dms.dto.DataTableResponse;
import com.swr.swrbackend.dms.dto.DocumentDTO;
import com.swr.swrbackend.dms.dto.DocumentFolderGridDTO;
import com.swr.swrbackend.dms.dto.DocumentGridDTO;
import com.swr.swrbackend.dms.dto.DocumentRevisionDTO;
import com.swr.swrbackend.dms.dto.DraftSendDocumentDTO;
import com.swr.swrbackend.dms.dto.FolderGridDTO;
import com.swr.swrbackend.dms.dto.NotRequiredDTO;
import com.swr.swrbackend.dms.dto.SendDocumentDTO;
import com.swr.swrbackend.dms.entity.Document;
import com.swr.swrbackend.dms.entity.DocumentFile;
import com.swr.swrbackend.dms.entity.SendDocument;
import com.swr.swrbackend.dms.repository.DocumentFileRepository;
import com.swr.swrbackend.dms.repository.DocumentRepository;
import com.swr.swrbackend.dms.repository.SendDocumentRepository;
import com.swr.swrbackend.dms.service.DocumentService;
import com.swr.swrbackend.dms.service.SendDocumentService;
import com.swr.swrbackend.entity.User;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/documents")
@RequiredArgsConstructor
public class DocumentController {

    private final DocumentService documentService;
    private final ObjectMapper objectMapper; 
    private final SendDocumentService sendDocumentService;
    private final SendDocumentRepository sendDocumentRepository;

    @Autowired
    private DocumentRepository documentRepository;

    @Autowired
    private DocumentFileRepository documentFileRepository;
    
    @Value("${file.upload-dir}")
    private String basePath;

    @GetMapping("/contracts-by-project")
    public ResponseEntity<List<String>> getContractsByProject(
            @RequestParam String projectName) {
        List<String> contracts = documentRepository.findContractNamesByProjectName(projectName);
        return ResponseEntity.ok(contracts);
    }
    
    @PostMapping(consumes = { "multipart/form-data" })
    public ResponseEntity<?> uploadFileWithMetaData(@ModelAttribute DocumentDTO documentDto,
            @RequestParam("files") List<MultipartFile> files, HttpSession session) {
        try {
            User user = (User) session.getAttribute("user");
            String userId = user.getUserId();
            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(documentService.uploadFileWithMetaData(documentDto, files, userId));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(ex.getMessage());
        }
    }
    
    @PostMapping("/filter-data")
    public ResponseEntity<DataTableResponse<DocumentGridDTO>> getFilteredDocuments(
            @RequestBody DataTableRequest request, HttpSession session) {
        int start = request.getStart();
        int length = request.getLength();
        int draw = request.getDraw();
        User user = (User) session.getAttribute("user");
        Map<Integer, List<String>> columnFilters = request.getColumnFilters();
        List<DocumentGridDTO> paginated = documentService.getFilteredDocuments(columnFilters, start, length, user);
        long recordsFiltered = documentService.countFilteredDocuments(columnFilters, user);

        DataTableResponse<DocumentGridDTO> response = new DataTableResponse<>();
        response.setDraw(draw);
        response.setRecordsTotal(documentService.countAllFiles(user));
        response.setRecordsFiltered(recordsFiltered);
        response.setData(paginated);

        return ResponseEntity.ok(response);
    }

    @PostMapping("/upload")
    public ResponseEntity<String> uploadDocument(
            @RequestParam("dto") String dtoJson,
            @RequestParam(value = "file", required = false) MultipartFile file,
            @RequestParam(value = "files", required = false) List<MultipartFile> files
    ) throws Exception {
        DocumentDTO dto = objectMapper.readValue(dtoJson, DocumentDTO.class);
        if (files != null && !files.isEmpty()) {
            documentService.saveMultipleDocuments(dto, files);
        } else {
            documentService.saveDocument(dto, file);
        }
        return ResponseEntity.ok("Document uploaded successfully");
    }

    @GetMapping("/download/{id}")
    public ResponseEntity<Resource> downloadFile(@PathVariable Long id) throws IOException {
        Document document = documentRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Document not found"));

        List<DocumentFile> files = documentFileRepository.findByDocument(document);
        if (files == null || files.isEmpty()) {
            throw new RuntimeException("No file attached to this document");
        }
        
        DocumentFile docFile = files.get(0);
        
        String filePathFromDb = docFile.getFilePath();
        String fileName = docFile.getFileName();
        String documentPath = document.getPath();
        
        System.out.println("=== DOWNLOAD DEBUG ===");
        System.out.println("DB File Path: " + filePathFromDb);
        System.out.println("File Name: " + fileName);
        System.out.println("Document Path: " + documentPath);
        System.out.println("Base Path: " + basePath);
        
        Path filePath = null;
        
        // Try different possible locations
        List<Path> possiblePaths = new ArrayList<>();
        
        // 1. Use the stored file path from DB
        if (filePathFromDb != null && !filePathFromDb.isEmpty()) {
            possiblePaths.add(Paths.get(filePathFromDb));
        }
        
        // 2. Base path + document path + filename (if document has a path/folder)
        if (documentPath != null && !documentPath.isEmpty()) {
            String cleanPath = documentPath.replace("/", java.io.File.separator).replace("\\", java.io.File.separator);
            possiblePaths.add(Paths.get(basePath, cleanPath, fileName));
            // Also try without the trailing separator
            possiblePaths.add(Paths.get(basePath, documentPath, fileName));
        }
        
        // 3. Base path + filename (root level)
        possiblePaths.add(Paths.get(basePath, fileName));
        
        // 4. Try basePath + filename from DB path
        if (filePathFromDb != null && !filePathFromDb.isEmpty()) {
            String dbFileName = Paths.get(filePathFromDb).getFileName().toString();
            possiblePaths.add(Paths.get(basePath, dbFileName));
        }
        
        // 5. Try project's uploads folder (fallback for old files)
        String projectRoot = System.getProperty("user.dir");
        possiblePaths.add(Paths.get(projectRoot, "uploads", fileName));
        
        // 6. Recursive search in basePath for the file
        if (Files.exists(Paths.get(basePath))) {
            try {
                Path foundFile = Files.walk(Paths.get(basePath))
                        .filter(Files::isRegularFile)
                        .filter(p -> p.getFileName().toString().equals(fileName))
                        .findFirst()
                        .orElse(null);
                if (foundFile != null) {
                    possiblePaths.add(foundFile);
                }
            } catch (IOException e) {
                System.out.println("Error searching recursively: " + e.getMessage());
            }
        }
        
        // Find existing file
        for (Path path : possiblePaths) {
            if (path != null && Files.exists(path)) {
                filePath = path;
                System.out.println("✓ FOUND at: " + path.toString());
                break;
            }
        }
        
        if (filePath == null) {
            System.out.println("❌ File not found in any location!");
            System.out.println("Expected locations:");
            System.out.println("  - " + Paths.get(basePath, fileName));
            if (documentPath != null && !documentPath.isEmpty()) {
                System.out.println("  - " + Paths.get(basePath, documentPath, fileName));
            }
            throw new RuntimeException("File not found: " + fileName + ". Please check if file exists in C:\\DMS\\" + (documentPath != null && !documentPath.isEmpty() ? documentPath + "\\" : "") + fileName);
        }
        
        Resource resource = new UrlResource(filePath.toUri());
        
        String fileExtension = fileName.toLowerCase();
        boolean isViewable = fileExtension.endsWith(".pdf") ||
                fileExtension.endsWith(".jpg") ||
                fileExtension.endsWith(".jpeg") ||
                fileExtension.endsWith(".png");
        
        String contentType = Files.probeContentType(filePath);
        if (contentType == null) {
            contentType = "application/octet-stream";
        }
        
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        (isViewable ? "inline" : "attachment") +
                        "; filename=\"" + fileName + "\"")
                .contentType(MediaType.parseMediaType(contentType))
                .body(resource);
    }

    @GetMapping("/view/{id}")
    public ResponseEntity<?> getDocumentDetails(@PathVariable Long id) {

        Document document = documentRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Document not found"));

        Map<String, Object> response = new HashMap<>();

        response.put("id", document.getId());

        response.put("fileName", document.getFileName());

        response.put("fileNumber", document.getFileNumber());

        response.put("revisionNo", document.getRevisionNo());

        response.put("projectName", document.getProjectName());

        response.put("contractName", document.getContractName());

        response.put("status", document.getCurrentStatus());

        response.put("path", document.getPath());

        response.put("department", document.getDepartment());

        response.put("createdBy", document.getCreatedBy());

        response.put("revisionDate", document.getRevisionDate());

        response.put("documentType", document.getDocumentType());

        response.put("reasonForUpdate", document.getReasonForUpdate());

        response.put("folderName", document.getFolderName());

        response.put("documentFile", document.getDocumentFile());

        response.put("createdDate", document.getCreatedDate());

        return ResponseEntity.ok(response);
    }

    @GetMapping("/debug/file-locations")
    public ResponseEntity<Map<String, Object>> debugFileLocations() {
        Map<String, Object> info = new HashMap<>();
        String projectRoot = System.getProperty("user.dir");
        
        info.put("project_root", projectRoot);
        info.put("base_path_configured", basePath);
        info.put("base_path_resolved", Paths.get(basePath).toAbsolutePath().toString());
        
        // Check C:\DMS folder
        Path dmsPath = Paths.get(basePath);
        info.put("dms_folder_exists", Files.exists(dmsPath));
        
        if (Files.exists(dmsPath)) {
            try {
                List<String> files = Files.list(dmsPath)
                        .limit(20)
                        .map(p -> p.getFileName().toString())
                        .collect(Collectors.toList());
                info.put("sample_files_in_dms", files);
                info.put("total_files_in_dms", Files.list(dmsPath).count());
                
                // Also list files in subfolders
                List<String> allFiles = Files.walk(dmsPath)
                        .filter(Files::isRegularFile)
                        .map(p -> p.getParent().getFileName().toString() + "/" + p.getFileName().toString())
                        .limit(20)
                        .collect(Collectors.toList());
                info.put("sample_files_in_subfolders", allFiles);
            } catch (IOException e) {
                info.put("dms_error", e.getMessage());
            }
        } else {
            info.put("dms_folder_status", "DMS folder does not exist at: " + dmsPath);
        }
        
        // Also check uploads folder for reference
        Path uploadsPath = Paths.get(projectRoot, "uploads");
        info.put("uploads_folder_exists", Files.exists(uploadsPath));
        
        if (Files.exists(uploadsPath)) {
            try {
                List<String> files = Files.list(uploadsPath)
                        .limit(20)
                        .map(p -> p.getFileName().toString())
                        .collect(Collectors.toList());
                info.put("sample_files_in_uploads", files);
            } catch (IOException e) {
                info.put("uploads_error", e.getMessage());
            }
        }
        
        return ResponseEntity.ok(info);
    }

    @PostMapping("/send")
    public ResponseEntity<String> sendDocument(@RequestBody SendDocumentDTO dto) {
        documentService.sendDocument(dto);
        return ResponseEntity.ok("Document sent successfully");
    }

    @PutMapping("/update/{id}")
    public ResponseEntity<String> updateDocument(
            @PathVariable Long id,
            @RequestParam("dto") String dtoJson,
            @RequestParam(value="file", required=false) MultipartFile file
    ) throws Exception {
        DocumentDTO dto = objectMapper.readValue(dtoJson, DocumentDTO.class);
        documentService.updateDocument(id, dto, file);
        return ResponseEntity.ok("Document updated successfully");
    }

    @PostMapping("/send-document")
    public ResponseEntity<String> saveOrSendDocument(
            @RequestBody SendDocumentDTO dto,
            HttpSession session,
            HttpServletRequest request) throws IOException {
        User user = (User) session.getAttribute("user");
        String baseUrl = request.getScheme() + "://"
                + request.getServerName()
                + ":" + request.getServerPort()
                + request.getContextPath();
        documentService.saveOrSendDocument(dto, user.getUserId(), baseUrl);
        return ResponseEntity.ok("Success");
    }
    
    @GetMapping("/drafts")
    public ResponseEntity<List<DraftSendDocumentDTO>> getDrafts() {
        List<SendDocument> drafts = sendDocumentRepository.findByStatusIgnoreCase("draft");
        List<DraftSendDocumentDTO> dtoList = drafts.stream().map(d -> {
            DraftSendDocumentDTO dto = new DraftSendDocumentDTO();
            dto.setId(d.getId());
            if (d.getDocument() != null) {
                dto.setDocId(d.getDocument().getId());
            }
            dto.setSendTo(d.getSendTo());
            dto.setSendSubject(d.getSendSubject());
            dto.setSendReason(d.getSendReason());
            dto.setResponseExpected(d.getResponseExpected());
            dto.setTargetResponseDate(d.getTargetResponseDate());
            dto.setAttachmentName(d.getAttachmentName());
            dto.setCreatedAt(d.getUpdatedAt());
            return dto;
        }).toList();
        return ResponseEntity.ok(dtoList);
    }

    @PostMapping("/not-required")
    public ResponseEntity<Long> markNotRequired(@RequestBody NotRequiredDTO dto, HttpSession session) {
        User user = (User) session.getAttribute("user");
        documentService.markNotRequired(dto, user.getUserId());
        return ResponseEntity.ok(dto.getDocumentId());
    }

    @GetMapping("/versions/{fileNumber}")
    public ResponseEntity<List<DocumentRevisionDTO>> getVersions(@PathVariable String fileNumber) {
        return ResponseEntity.ok(documentService.getDocumentVersions(fileNumber));
    }
    
    @PostMapping("/root-files")
    public ResponseEntity<List<DocumentFolderGridDTO>> getRootFiles(
            @RequestBody FolderGridDTO folderGridDto,
            HttpSession session) {
        User user = (User) session.getAttribute("user");
        List<String> projects = folderGridDto.getProjects();
        List<String> contracts = folderGridDto.getContracts();
        
        List<DocumentFolderGridDTO> files;
        
        if (CommonUtil.isITAdminOrSuperUser(user)) {
            files = documentRepository.getRootFiles(projects, contracts);
        } else {
            files = documentRepository.getRootFilesWithUser(user.getUserId(), projects, contracts);
        }
        
        return ResponseEntity.ok(files);
    }
}