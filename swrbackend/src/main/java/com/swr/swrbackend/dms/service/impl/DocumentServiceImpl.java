package com.swr.swrbackend.dms.service.impl;

import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.lang.reflect.InvocationTargetException;
import java.lang.reflect.Method;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.text.ParseException;
import java.text.SimpleDateFormat;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Lazy;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import com.swr.swrbackend.dms.common.CommonUtil;
import com.swr.swrbackend.dms.constant.Constant;
import com.swr.swrbackend.dms.dto.ContractDTO;
import com.swr.swrbackend.dms.dto.DocumentDTO;
import com.swr.swrbackend.dms.dto.DocumentGridDTO;
import com.swr.swrbackend.dms.dto.DocumentRevisionDTO;
import com.swr.swrbackend.dms.dto.MetaDataDto;
import com.swr.swrbackend.dms.dto.NotRequiredDTO;
import com.swr.swrbackend.dms.dto.ProjectDTO;
import com.swr.swrbackend.dms.dto.SaveMetaDataDto;
import com.swr.swrbackend.dms.dto.SendDocumentDTO;
import com.swr.swrbackend.dms.entity.Department;
import com.swr.swrbackend.dms.entity.Document;
import com.swr.swrbackend.dms.entity.DocumentFile;
import com.swr.swrbackend.dms.entity.DocumentRevision;
import com.swr.swrbackend.dms.entity.Folder;
import com.swr.swrbackend.dms.entity.MetaData;
import com.swr.swrbackend.dms.entity.SendDocument;
import com.swr.swrbackend.dms.entity.Status;
import com.swr.swrbackend.dms.entity.SubFolder;
import com.swr.swrbackend.dms.entity.UploadedMetaData;
import com.swr.swrbackend.dms.repository.DepartmentRepository;
import com.swr.swrbackend.dms.repository.DocumentFileRepository;
import com.swr.swrbackend.dms.repository.DocumentRepository;
import com.swr.swrbackend.dms.repository.DocumentRevisionRepository;
import com.swr.swrbackend.dms.repository.FolderRepository;
import com.swr.swrbackend.dms.repository.MetaDataRepository;
import com.swr.swrbackend.dms.repository.SendDocumentRepository;
import com.swr.swrbackend.dms.repository.StatusRepository;
import com.swr.swrbackend.dms.repository.SubFolderRepository;
import com.swr.swrbackend.dms.repository.UploadedMetaDataRepository;
import com.swr.swrbackend.dms.service.DocumentService;
import com.swr.swrbackend.entity.User;
import com.swr.swrbackend.repo.UserDao;
import com.swr.swrbackend.service.ContractService;
import com.swr.swrbackend.service.ProjectService;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import jakarta.persistence.Query;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class DocumentServiceImpl implements DocumentService {

    @Autowired
    @Qualifier("dmsDocumentRepository")
    private final DocumentRepository documentRepository;
    @Lazy
    @Autowired
    private  DocumentService documentService;
    
    private final DocumentFileRepository documentFileRepository;
    private final DocumentRevisionRepository documentRevisionRepository;
    private final FolderRepository folderRepository;
    private final SubFolderRepository subFolderRepository;
    private final DepartmentRepository departmentRepository;
    private final StatusRepository statusRepository;
    private final UserDao userRepository;
    private final SendDocumentRepository sendDocumentRepository;
	private final UploadedMetaDataRepository uploadedMetaDataRepository;
	private final MetaDataRepository metaDataRepository;
	private final ProjectService projectService;
	private final ContractService contractService;
	private final ApiEmailService apiEmailService;

    @Value("${file.upload-dir}")
	private String basePath;

	@Value("${file.zip-dir}")
	private String zipPath;

	@Value("${spring.mail.host}")
	private String emailHost;

	@Value("${spring.mail.username}")
	private String emailUserName;

	@Value("${spring.mail.password}")
	private String emailPassword;


    private final String uploadDir = "uploads/";

	
	@PersistenceContext(unitName = "dmsPU")
	private EntityManager entityManager;
    
    private static final DateTimeFormatter DATE_TIME_FORMATTER = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");

    
@Override
@Transactional
public void saveDocument(DocumentDTO dto, MultipartFile file) throws Exception {

    Document document = new Document();

    document.setFileName(dto.getFileName());
    document.setFileNumber(dto.getFileNumber());
    document.setRevisionNo(dto.getRevisionNo());
    document.setRevisionDate(dto.getRevisionDate());

    document.setProjectName(dto.getProjectName());
    document.setContractName(dto.getContractName());

    document.setPath(dto.getPath() != null ? dto.getPath().trim() : "");

    if (dto.getDepartment() != null && !dto.getDepartment().trim().isEmpty()) {
        Long deptId = Long.parseLong(dto.getDepartment().trim());
        Department department = departmentRepository.findById(deptId).orElse(null);
        document.setDepartment(department);
    }

    if (dto.getCurrentStatus() != null && !dto.getCurrentStatus().trim().isEmpty()) {
        Long statusId = Long.parseLong(dto.getCurrentStatus().trim());
        Status status = statusRepository.findById(statusId).orElse(null);
        document.setCurrentStatus(status);
    }

    document.setCreatedBy("SYSTEM");
    document.setCreatedAt(LocalDateTime.now());

    Folder folder = getOrCreateFolderByPath(dto.getPath());
    if (folder != null) {
        document.setFolder(folder);
    }

    document = documentRepository.save(document);

    if (file != null && !file.isEmpty()) {
        // Use the configured DMS directory from application.properties (C:\DMS)
        Path uploadPath = Paths.get(basePath);
        
        if (!Files.exists(uploadPath)) {
            Files.createDirectories(uploadPath);
        }
        
        // Generate a unique filename
        String originalFilename = file.getOriginalFilename();
        String extension = "";
        String baseName = originalFilename;
        
        if (originalFilename != null && originalFilename.contains(".")) {
            extension = originalFilename.substring(originalFilename.lastIndexOf("."));
            baseName = originalFilename.substring(0, originalFilename.lastIndexOf("."));
        }
        
        String storedFileName = System.currentTimeMillis() + "_" + baseName + extension;
        
        Path filePath = uploadPath.resolve(storedFileName);
        
        Files.copy(file.getInputStream(), filePath, StandardCopyOption.REPLACE_EXISTING);
        
        DocumentFile docFile = new DocumentFile();
        docFile.setFileName(storedFileName);
        docFile.setFileType(file.getContentType());
        // Store the FULL ABSOLUTE path
        docFile.setFilePath(filePath.toAbsolutePath().toString());
        docFile.setDocument(document);
        
        documentFileRepository.save(docFile);
        
        System.out.println("File saved to: " + filePath.toAbsolutePath().toString());
    }

    DocumentRevision revision = new DocumentRevision();
    revision.setFileName(dto.getFileName());
    revision.setFileNumber(dto.getFileNumber());
    revision.setRevisionNo(dto.getRevisionNo());
    revision.setRevisionDate(dto.getRevisionDate());
    revision.setDocument(document);

    documentRevisionRepository.save(revision);
}

    @Override
    public ResponseEntity<Resource> downloadDocument(Long id) throws Exception {

        Document document = documentRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Document not found"));

        if (document.getDocumentFiles() == null || document.getDocumentFiles().isEmpty()) {
            throw new RuntimeException("No file attached to this document");
        }

        DocumentFile file = document.getDocumentFiles().get(0);

        Path path = Paths.get(file.getFilePath());

        Resource resource = new UrlResource(path.toUri());

        if (!resource.exists()) {
            throw new RuntimeException("File not found in storage");
        }

        String contentType = Files.probeContentType(path);
        if (contentType == null) {
            contentType = "application/octet-stream";
        }

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=\"" + file.getFileName() + "\"")
                .header(HttpHeaders.CONTENT_TYPE, contentType)
                .body(resource);
    }

    private String buildFolderPath(Folder folder) {

        if (folder == null) return "";

        List<String> parts = new ArrayList<>();
        Folder current = folder;

        while (current != null) {

            parts.add(0, current.getName().trim()); 

            if (current.getParentId() != null) {
                current = folderRepository.findById(current.getParentId()).orElse(null);
            } else {
                current = null;
            }
        }

        return String.join("/", parts); 
    }

    private Folder getOrCreateFolderByPath(String path) {

        if (path == null || path.trim().isEmpty()) return null;

        String[] parts = path.split("/");
        Folder parent = null;

        for (String name : parts) {

            String trimmed = name.trim();
            if (trimmed.isEmpty()) continue;

            Long parentId = (parent != null) ? parent.getId() : null;

            Folder existing = folderRepository
                    .findByNameAndParentId(trimmed, parentId)
                    .orElse(null);

            if (existing == null) {

                Folder newFolder = new Folder();
                newFolder.setName(trimmed);
                newFolder.setParentId(parentId);

                existing = folderRepository.save(newFolder);
            }

            parent = existing;
        }

        return parent;
    }
    
  @Override
@Transactional
public DocumentDTO uploadFileWithMetaData(DocumentDTO documentDto, List<MultipartFile> files, String userId) {

    String path = documentDto.getPath();

    Department department = departmentRepository.findByName(documentDto.getDepartment()).get();
    Status status = statusRepository.findByName(documentDto.getCurrentStatus()).get();
    User user = userRepository.findById(userId).get();

    Optional<Document> documentInDBOptional = documentRepository.findByFileName(documentDto.getFileName());

    
    if (documentInDBOptional.isPresent()) {

        Document document = documentInDBOptional.get();

        if (!document.getFileNumber().equals(documentDto.getFileNumber())) {

            return DocumentDTO.builder()
                    .fileName(document.getFileName())
                    .fileNumber(document.getFileNumber())
                    .revisionNo(document.getRevisionNo())
                    .revisionDate(document.getRevisionDate())
                    .path(document.getPath())
                    .department(department.getName())
                    .currentStatus(status.getName())
                    .errorMessage("File name already exists with File number: "
                            + document.getFileNumber())
                    .projectName(document.getProjectName())
                    .contractName(document.getContractName())
                    .build();
        }
    }

    documentInDBOptional = documentRepository.findByFileNumber(documentDto.getFileNumber());

    
    if (documentInDBOptional.isPresent()) {

        Document document = documentInDBOptional.get();

        if (!document.getFileName().equals(documentDto.getFileName())) {

            return DocumentDTO.builder()
                    .fileName(document.getFileName())
                    .fileNumber(document.getFileNumber())
                    .revisionNo(document.getRevisionNo())
                    .revisionDate(document.getRevisionDate())
                    .path(document.getPath())
                    .department(department.getName())
                    .currentStatus(status.getName())
                    .errorMessage("File number already exists for File name: "
                            + document.getFileName())
                    .projectName(document.getProjectName())
                    .contractName(document.getContractName())
                    .build();
        }
    }

    documentInDBOptional = documentRepository
            .findByFileNameAndFileNumber(documentDto.getFileName(), documentDto.getFileNumber());

    // 3️⃣ Revision validation
    if (documentInDBOptional.isPresent()) {

        Document document = documentInDBOptional.get();

        if (isSmaller(documentDto.getRevisionNo(), document.getRevisionNo())) {

            return DocumentDTO.builder()
                    .fileName(document.getFileName())
                    .fileNumber(document.getFileNumber())
                    .revisionNo(document.getRevisionNo())
                    .revisionDate(document.getRevisionDate())
                    .path(document.getPath())
                    .department(department.getName())
                    .currentStatus(status.getName())
                    .errorMessage("Revision number must be greater than "
                            + document.getRevisionNo())
                    .projectName(document.getProjectName())
                    .contractName(document.getContractName())
                    .build();
        }
    }

    // 🔄 UPDATE EXISTING DOCUMENT
    if (documentInDBOptional.isPresent()) {

        Document documentInDB = documentInDBOptional.get();

        List<DocumentFile> archivedFiles;

        try {
            archivedFiles = moveFilesToArchiveFolder(documentInDB.getDocumentFiles(), path);
        } catch (IOException e) {
            return DocumentDTO.builder()
                    .errorMessage("Error archiving files")
                    .build();
        }

        List<DocumentFile> newFiles;

        try {
            newFiles = saveNewFilesToPath(path, files);
        } catch (IOException e) {
            return DocumentDTO.builder()
                    .errorMessage("Error saving files")
                    .build();
        }

        Document document = Document.builder()
                .fileName(documentDto.getFileName())
                .fileNumber(documentDto.getFileNumber())
                .revisionNo(documentDto.getRevisionNo())
                .revisionDate(documentDto.getRevisionDate())
                .path(path)
                .department(department)
                .documentFiles(newFiles)
                .currentStatus(status)
                .fileDBNumber(UUID.randomUUID().toString())
                .projectName(documentDto.getProjectName())
                .contractName(documentDto.getContractName())
                .reasonForUpdate(documentDto.getReasonForUpdate())
                .createdBy(userId)
                .createdByUser(user.getUserName())
                .build();

        Document savedDocument = documentRepository.save(document);

        for (DocumentFile f : newFiles) {
            f.setDocument(savedDocument);
            documentFileRepository.save(f);
        }

        // revision record
        DocumentRevision revision = DocumentRevision.builder()
                .fileName(documentInDB.getFileName())
                .fileNumber(documentInDB.getFileNumber())
                .revisionNo(documentInDB.getRevisionNo())
                .revisionDate(documentInDB.getRevisionDate())
                .path(documentInDB.getPath())
                .department(department)
                .currentStatus(status)
                .documentFiles(archivedFiles)
                .fileDBNumber(documentInDB.getFileDBNumber())
                .createdBy(documentInDB.getCreatedBy())
                .createdByUser(documentInDB.getCreatedByUser())
                .projectName(documentInDB.getProjectName())
                .contractName(documentInDB.getContractName())
                .reasonForUpdate(documentInDB.getReasonForUpdate())
                .build();

        documentRevisionRepository.save(revision);

        documentRepository.delete(documentInDB);

        return mapTODto(savedDocument, department, status);
    }

    // 🆕 NEW DOCUMENT
    return saveNewDocument(documentDto, files, path, department, status, userId);
}

    private boolean isSmaller(String uiRevisionNo, String dbRevisionNo) {
		String numberPart = uiRevisionNo.substring(1); // "01"

		// Convert to integer
		int uiRevisionNoValue = Integer.parseInt(numberPart);

		numberPart = dbRevisionNo.substring(1); // "01"

		// Convert to integer
		int dbRevisionNoValue = Integer.parseInt(numberPart);

		if (dbRevisionNoValue >= uiRevisionNoValue) {
			return true;
		}

		return false;
	}

    private List<DocumentFile> moveFilesToArchiveFolder(List<DocumentFile> files, String path)
            throws IOException {

        List<DocumentFile> savedFiles = new ArrayList<>();

        String cleanPath = normalizePath(path);

        String archiveFolderPath = basePath + "\\" + cleanPath + "\\archive\\";

        File directory = new File(archiveFolderPath);
        if (!directory.exists()) {
            directory.mkdirs();
        }

        for (DocumentFile file : files) {

            String original = file.getFileName();

            String name = original.substring(0, original.lastIndexOf("."));
            String ext = original.substring(original.lastIndexOf(".") + 1);

            String newFileName = name + "_" + System.currentTimeMillis() + "." + ext;

            Path sourcePath = Paths.get(file.getFilePath());
            Path targetPath = Paths.get(archiveFolderPath + newFileName);

            Files.move(sourcePath, targetPath, StandardCopyOption.REPLACE_EXISTING);

            DocumentFile newFile = new DocumentFile();
            newFile.setFileName(newFileName);
            newFile.setFilePath(targetPath.toString());
            newFile.setFileType(ext);

            savedFiles.add(newFile);
        }

        return savedFiles;
    }

    private DocumentDTO mapTODto(Document document, Department department, Status status) {

        return DocumentDTO.builder()
                .fileName(document.getFileName())
                .fileNumber(document.getFileNumber())
                .revisionNo(document.getRevisionNo())
                .revisionDate(document.getRevisionDate())
                .path(document.getPath())
                .department(department.getName())
                .currentStatus(status.getName())
                .projectName(document.getProjectName())
                .contractName(document.getContractName())
                .reasonForUpdate(document.getReasonForUpdate())
                .build();
    }

	private DocumentDTO saveNewDocument(
            DocumentDTO documentDto,
            List<MultipartFile> files,
            String path,
            Department department,
            Status status,
            String userId) {

        List<DocumentFile> newDocumentFiles;
        User user = userRepository.findById(userId).get();

        try {
            newDocumentFiles = saveNewFilesToPath(path, files); 
        } catch (IOException e) {
            return DocumentDTO.builder()
                    .errorMessage("Error saving files to filesystem")
                    .build();
        }

        Document document = Document.builder()
                .fileName(documentDto.getFileName())
                .fileNumber(documentDto.getFileNumber())
                .revisionNo("R01")
                .revisionDate(documentDto.getRevisionDate())
                .path(path)  
                .department(department)
                .currentStatus(status)
                .fileDBNumber(UUID.randomUUID().toString())
                .projectName(documentDto.getProjectName())
                .contractName(documentDto.getContractName())
                .reasonForUpdate(documentDto.getReasonForUpdate())
                .createdBy(userId)
                .createdByUser(user.getUserName())
                .build();

        Document savedDocument = documentRepository.save(document);

        for (DocumentFile file : newDocumentFiles) {
            file.setDocument(savedDocument);
            documentFileRepository.save(file);
        }

        return mapTODto(savedDocument, department, status);
    }

    
    @Override
    @Transactional
    public void saveMultipleDocuments(DocumentDTO dto, List<MultipartFile> files) throws Exception {

        for (MultipartFile file : files) {
            saveDocument(dto, file);
        }
    }

    private List<DocumentFile> saveNewFilesToSubFolder(SubFolder subFolder, List<MultipartFile> files)
			throws IOException {
		List<DocumentFile> savedFiles = new ArrayList<>();

		// Create full path for subfolder
		String subFolderPath = basePath + "\\" + subFolder.getFolder().getName() + "\\" + subFolder.getName() + "\\";

		// Ensure the directory exists
		File directory = new File(subFolderPath);
		if (!directory.exists()) {
			directory.mkdirs(); // create folder if not exists
		}

		for (MultipartFile file : files) {
			if (!file.isEmpty()) {
				try {

					String targetFileName = file.getOriginalFilename().split("\\.")[0] + System.currentTimeMillis()
							+ "." + file.getOriginalFilename().split("\\.")[1];
					// Destination file path
					String filePath = subFolderPath + targetFileName;

					// Save the file to disk
					File dest = new File(filePath);
					file.transferTo(dest);

					// Create and add DocumentFile record (you may adjust fields)
					DocumentFile documentFile = new DocumentFile();
					documentFile.setFileName(targetFileName);
					documentFile.setFilePath(filePath);
					documentFile.setFileType(getExtension(dest));
					// assuming relation exists
					DocumentFile savedDocumentFile = documentFileRepository.save(documentFile);

					savedFiles.add(savedDocumentFile);

				} catch (IOException e) {
					throw e;
					// Optional: log or throw a custom exception
				}
			}
		}

		return savedFiles;
	}

    private List<DocumentFile> saveNewFilesToPath(String path, List<MultipartFile> files)
        throws IOException {

    List<DocumentFile> savedFiles = new ArrayList<>();
    
    String fullPath;
    if (path != null && !path.trim().isEmpty()) {
        // Clean the path - replace forward slashes with backslashes
        String cleanPath = path.trim()
                .replace(" / ", File.separator)
                .replace("/", File.separator)
                .replace("\\\\", File.separator);
        
        // Remove trailing separator if exists
        if (cleanPath.endsWith(File.separator)) {
            cleanPath = cleanPath.substring(0, cleanPath.length() - 1);
        }
        
        fullPath = basePath + File.separator + cleanPath + File.separator;
    } else {
        fullPath = basePath + File.separator;
    }

    System.out.println("Saving files to path: " + fullPath);
    
    File directory = new File(fullPath);
    if (!directory.exists()) {
        boolean created = directory.mkdirs();
        System.out.println("Created directory: " + fullPath + " - Success: " + created);
    }

    for (MultipartFile file : files) {
        if (!file.isEmpty()) {
            String original = file.getOriginalFilename();
            String name = original.substring(0, original.lastIndexOf("."));
            String ext = original.substring(original.lastIndexOf(".") + 1);
            String newFileName = name + "_" + System.currentTimeMillis() + "." + ext;
            Path filePath = Paths.get(fullPath + newFileName);
            Files.copy(file.getInputStream(), filePath, StandardCopyOption.REPLACE_EXISTING);
            
            System.out.println("File saved to: " + filePath.toString());
            
            DocumentFile docFile = new DocumentFile();
            docFile.setFileName(newFileName);
            docFile.setFilePath(filePath.toString());
            docFile.setFileType(ext);
            savedFiles.add(docFile);
        }
    }
    
    return savedFiles;
}

    private String normalizePath(String path) {

        if (path == null) return "";

        return path
                .trim()
                .replaceAll("\\s*/\\s*", "\\\\")  
                .replaceAll("\\\\+", "\\\\")    
                .replaceAll("\\s+$", "");       
    }

	public static String getExtension(File file) {
		String name = file.getName();
		int lastIndex = name.lastIndexOf(".");
		if (lastIndex != -1 && lastIndex < name.length() - 1) {
			return name.substring(lastIndex + 1);
		}
		return "";
	}

    @Override
@Transactional
public void updateDocument(Long id, DocumentDTO dto, MultipartFile file) throws Exception {
    Document document = documentRepository.findById(id)
            .orElseThrow(() -> new RuntimeException("Document not found"));

    System.out.println("=== UPDATE DOCUMENT DEBUG ===");
    System.out.println("Document ID: " + id);
    System.out.println("DTO Path: " + dto.getPath());
    System.out.println("Existing Document Path: " + document.getPath());
    System.out.println("Existing Document Files count: " + (document.getDocumentFiles() != null ? document.getDocumentFiles().size() : 0));

    // Update document metadata
    if (dto.getFileName() != null) {
        document.setFileName(dto.getFileName());
    }
    if (dto.getFileNumber() != null) {
        document.setFileNumber(dto.getFileNumber());
    }
    if (dto.getRevisionNo() != null) {
        document.setRevisionNo(dto.getRevisionNo());
    }
    if (dto.getRevisionDate() != null) {
        document.setRevisionDate(dto.getRevisionDate());
    }
    if (dto.getProjectName() != null) {
        document.setProjectName(dto.getProjectName());
    }
    if (dto.getContractName() != null) {
        document.setContractName(dto.getContractName());
    }
    
    // CRITICAL: Update the path from DTO
    if (dto.getPath() != null && !dto.getPath().isEmpty()) {
        document.setPath(dto.getPath());
        System.out.println("Updated document path to: " + document.getPath());
    }
    
    if (dto.getDepartment() != null) {
        Department department = departmentRepository
                .findById(Long.parseLong(dto.getDepartment()))
                .orElse(null);
        document.setDepartment(department);
    }
    if (dto.getCurrentStatus() != null) {
        Status status = statusRepository
                .findById(Long.parseLong(dto.getCurrentStatus()))
                .orElse(null);
        document.setCurrentStatus(status);
    }
    if (dto.getReasonForUpdate() != null) {
        document.setReasonForUpdate(dto.getReasonForUpdate());
    }

    document.setUpdatedAt(LocalDateTime.now());

    if (dto.getFolderId() != null) {
        Folder folder = folderRepository.findById(dto.getFolderId())
                .orElseThrow(() -> new RuntimeException("Folder not found"));
        document.setFolder(folder);
        document.setPath(buildFolderPath(folder));
        System.out.println("Updated path from folder: " + document.getPath());
    }

    document = documentRepository.save(document);
    System.out.println("Document saved with path: " + document.getPath());

    // Handle new file upload
    if (file != null && !file.isEmpty()) {
        
        // STEP 1: Delete old physical files
        if (document.getDocumentFiles() != null && !document.getDocumentFiles().isEmpty()) {
            for (DocumentFile oldDocFile : document.getDocumentFiles()) {
                try {
                    Path oldPath = Paths.get(oldDocFile.getFilePath());
                    if (Files.exists(oldPath)) {
                        Files.deleteIfExists(oldPath);
                        System.out.println("Deleted old physical file: " + oldPath.toString());
                    }
                } catch (Exception e) {
                    System.out.println("Could not delete old file: " + e.getMessage());
                }
            }
            
            // STEP 2: Remove old file records from database
            documentFileRepository.deleteAll(document.getDocumentFiles());
            document.getDocumentFiles().clear();
            System.out.println("Cleared old file records from database");
        }
        
        // STEP 3: Determine where to save the new file
        Path uploadPath;
        String docPath = document.getPath();
        
        if (docPath != null && !docPath.trim().isEmpty() && !docPath.equals("/")) {
            String cleanPath = docPath.trim();
            if (cleanPath.startsWith("/")) cleanPath = cleanPath.substring(1);
            if (cleanPath.endsWith("/")) cleanPath = cleanPath.substring(0, cleanPath.length() - 1);
            cleanPath = cleanPath.replace("/", File.separator);
            uploadPath = Paths.get(basePath, cleanPath);
            System.out.println("Saving to subfolder: " + uploadPath.toString());
        } else {
            uploadPath = Paths.get(basePath);
            System.out.println("Saving to root DMS folder: " + uploadPath.toString());
        }
        
        if (!Files.exists(uploadPath)) {
            Files.createDirectories(uploadPath);
            System.out.println("Created directory: " + uploadPath.toString());
        }
        
        // STEP 4: Save the new file
        String originalFilename = file.getOriginalFilename();
        String extension = "";
        String baseName = originalFilename;
        
        if (originalFilename != null && originalFilename.contains(".")) {
            extension = originalFilename.substring(originalFilename.lastIndexOf("."));
            baseName = originalFilename.substring(0, originalFilename.lastIndexOf("."));
        }
        
        String storedFileName = System.currentTimeMillis() + "_" + baseName + extension;
        Path newFilePath = uploadPath.resolve(storedFileName);
        Files.copy(file.getInputStream(), newFilePath, StandardCopyOption.REPLACE_EXISTING);
        System.out.println("New file saved to: " + newFilePath.toAbsolutePath().toString());
        
        // STEP 5: Create new DocumentFile record
        DocumentFile docFile = new DocumentFile();
        docFile.setFileName(storedFileName);
        docFile.setFileType(file.getContentType());
        docFile.setFilePath(newFilePath.toAbsolutePath().toString());
        docFile.setDocument(document);
        
        DocumentFile savedFile = documentFileRepository.save(docFile);
        System.out.println("New file record saved with ID: " + savedFile.getId());
        
        // STEP 6: Add to document's collection
        if (document.getDocumentFiles() == null) {
            document.setDocumentFiles(new ArrayList<>());
        }
        document.getDocumentFiles().add(savedFile);
        documentRepository.save(document);
        System.out.println("Document updated with new file reference");
    }

    // Save revision history
    DocumentRevision revision = new DocumentRevision();
    revision.setFileName(document.getFileName());
    revision.setFileNumber(document.getFileNumber());
    revision.setRevisionNo(dto.getRevisionNo() != null ? dto.getRevisionNo() : document.getRevisionNo());
    revision.setRevisionDate(dto.getRevisionDate() != null ? dto.getRevisionDate() : document.getRevisionDate());
    revision.setPath(document.getPath());
    revision.setProjectName(document.getProjectName());
    revision.setContractName(document.getContractName());
    revision.setReasonForUpdate(dto.getReasonForUpdate());
    revision.setCreatedBy(document.getCreatedBy());
    revision.setCreatedByUser(document.getCreatedByUser());
    revision.setDocument(document);

    documentRevisionRepository.save(revision);
    
    System.out.println("=== UPDATE COMPLETE ===");
}

    @Override
    public List<DocumentRevisionDTO> getDocumentVersions(String fileNumber) {

        return documentRevisionRepository
                .findAllByFileNumberAndFileName(fileNumber, null);
    }

    @Override
    public void sendDocument(SendDocumentDTO dto) {
        
    }


    @Override
	public void markNotRequired(NotRequiredDTO dto, String userId) {

		Document document = documentRepository.findById(dto.getDocumentId())
				.orElseThrow(() -> new RuntimeException("Document not found"));

		List<DocumentFile> archivedFiles = new ArrayList<>();

		try {
			archivedFiles = this.moveFilesToArchiveFolder(document.getDocumentFiles(), dto.getPath());
		} catch (IOException e) {
			e.printStackTrace();
		}

		document.getDocumentFiles().clear();

		for (DocumentFile archivedFile : archivedFiles) {
			archivedFile.setDocument(document);
			documentFileRepository.save(archivedFile);
			document.getDocumentFiles().add(archivedFile);
		}

		document.setNotRequired(true);
		document.setNotRequiredBy(userId);

		documentRepository.save(document);
	}

    @Override
    public String saveOrSendDocument(SendDocumentDTO dto, String userId, String baseUrl) {

        String frontendBaseUrl;

        String host = baseUrl
                .replace("http://", "")
                .replace("https://", "");

        if (host.contains("localhost")) {

            frontendBaseUrl = "http://localhost:3000";

        } else {

            frontendBaseUrl = "https://" + host;
        }

        

        if ("Send".equals(dto.getStatus()) && (dto.getSendToUserId() == null || dto.getSendToUserId().isBlank())) {
            throw new RuntimeException("Recipient is required to send document");
        }

        SendDocument sendDocument = mapDTOToSendDocument(dto, userId);
        sendDocument = sendDocumentRepository.save(sendDocument);

        String openUrl =
                frontendBaseUrl +
                "/swrpmis/updateforms/dms/dms-documents?documentId=" + sendDocument.getDocument().getId();

        if ("Send".equals(dto.getStatus())) {
            User userTo = userRepository.findByEmailId(sendDocument.getSendTo())
                    .orElseThrow(() -> new RuntimeException("Recipient user not found"));
            User sendBy = userRepository.findById(sendDocument.getCreatedBy())
                    .orElseThrow(() -> new RuntimeException("Sender user not found"));

            String htmlContent = String.format("""
                    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; border: 1px solid #ddd;">
                        <div style="background-color: #004B87; color: white; padding: 15px; font-size: 20px; font-weight: bold;">
                            New Document Notification
                        </div>
                        <div style="padding: 20px; color: #333;">
                            <p>Dear %s,</p>
                            <p><strong>%s</strong> has sent a document.</p>
                            <table style="width: 100%%; margin-top: 15px; font-size: 14px;">
                                <tr><td><strong>Reason</strong></td><td>: %s</td></tr>
                                <tr><td><strong>Response Expected</strong></td><td>: %s</td></tr>
                                <tr><td><strong>Target Date</strong></td><td>: %s</td></tr>
                                <tr><td><strong>Attachments</strong></td><td>: %s</td></tr>
                            </table>
                            <p style="margin-top: 30px;">Regards,<br/>%s</p>
                        </div>
                        <div style="background-color: green; padding: 15px; text-align: center;">
                            <a href="%s" style="background-color: green; color: white; padding: 10px 20px; text-decoration: none; border-radius: 4px;">Document Location</a>
                        </div>
                    </div>
                    """,
                    userTo.getUserName(),
                    sendBy.getUserName(),
                    sendDocument.getSendReason(),
                    sendDocument.getResponseExpected(),
                    sendDocument.getTargetResponseDate(),
                    sendDocument.getAttachmentName(),
                    sendBy.getUserName(),
                    // baseUrl + "/document.html"
                    openUrl
            );

            List<String> toList = List.of(dto.getSendTo());
            List<String> ccList = (dto.getSendCc() != null && !dto.getSendCc().isBlank())
                    ? List.of(dto.getSendCc().split(","))
                    : null;

            boolean sent = apiEmailService.sendEmail(
                    toList,
                    ccList,
                    dto.getSendSubject(),
                    htmlContent,
                    sendBy.getUserName()
            );

            if (!sent) {
               System.out.print("Failed to send document notification email to {}");
            }
        }

        return "";
    }

	private SendDocument mapDTOToSendDocument(SendDocumentDTO dto, String userId) {

        SendDocument sendDocument;

        if (dto.getId() != null) {
            sendDocument = sendDocumentRepository.findById(dto.getId())
                    .orElseThrow(() -> new RuntimeException("Draft not found"));
        } else {
            sendDocument = new SendDocument();
        }

        if (dto.getDocId() == null) {
            throw new RuntimeException("Document ID is missing.");
        }

        Document document = documentRepository.findById(dto.getDocId())
                .orElseThrow(() -> new RuntimeException("Document not found"));

        sendDocument.setDocument(document);
        sendDocument.setAttachmentName(dto.getAttachmentName());
        sendDocument.setSendTo(dto.getSendTo());
        sendDocument.setSendToUserId(dto.getSendToUserId());
        sendDocument.setSendCc(dto.getSendCc());
        sendDocument.setSendCcUserId(dto.getSendCcUserId());
        sendDocument.setSendSubject(dto.getSendSubject());
        sendDocument.setSendReason(dto.getSendReason());
        sendDocument.setResponseExpected(dto.getResponseExpected());
        sendDocument.setTargetResponseDate(dto.getTargetResponseDate());
        sendDocument.setStatus(dto.getStatus());
        sendDocument.setCreatedBy(userId);

        return sendDocument;
    }


	public String validateUploadDocument(String... args) {
		if (args[0] == null) {
			return "Upload Document Cannot be empty";
		} else if (args[0].length() == 0) {
			return "Upload Document Cannot be empty";
		}
		return "";
	}

	public String validateDepartment(String... args) {
		Optional<Department> department = departmentRepository.findByName(args[0]);
		if (department.isPresent()) {
			return "";
		}
		return "\"" + args[0] + "\" Department does not exists";
	}

	public String validateStatus(String... args) {
		Optional<Status> status = statusRepository.findByName(args[0]);
		if (status.isPresent()) {
			return "";
		}
		return "\"" + args[0] + "\" Status does not exists";
	}

	public String validateSubFolder(String... args) {
		Optional<Folder> folder = folderRepository.findByName(args[0]);
		if (folder.isPresent()) {
			List<SubFolder> subFolders = subFolderRepository.findByFolderId(folder.get().getId());
			if (subFolders != null && subFolders.size() > 0) {
				for (SubFolder subFolder : subFolders) {
					if (subFolder.getName().equals(args[1])) {
						return "";
					}
				}
			}
		}

		return "\"" + args[1] + "\" Sub-Folder does not exists";
	}

	public String validateFolder(String... args) {
		Optional<Folder> folder = folderRepository.findByName(args[0]);
		if (folder.isPresent()) {
			return "";
		}
		return "\"" + args[0] + "\" Folder does not exists";
	}

	public String validateProjectName(String... args) {

	    if (args.length < 3) {
	        return "Invalid input for Project validation";
	    }

	    List<ProjectDTO> projectDtos =
	            projectService.getProjects(args[1], args[2]);

	    for (ProjectDTO projectDTO : projectDtos) {

	        if (projectDTO.getName() != null &&
	            projectDTO.getName().equalsIgnoreCase(args[0])) {

	            return "";
	        }
	    }

	    return "\"" + args[0] + "\" Project Name does not exists";
	}

	public String validateContractName(String... args) {
		List<ContractDTO> contractDTOs = contractService.getContracts(args[1], args[2]);
		for (ContractDTO contractDTO : contractDTOs) {
			if (args[0] != null && args[0].equalsIgnoreCase(contractDTO.getName())) {
				return "";
			}
		}
		return "\"" + args[0] + "\" Contract Name does not exists";
	}

	public String validateRevisionDate(String... args) {
		if (args[0] == null || args[0].trim().isEmpty()) {
			return "Revision Date cannot be null";
		}

		SimpleDateFormat sdf = new SimpleDateFormat("yyyy-mm-dd");
		sdf.setLenient(false); // Strict parsing

		try {
			sdf.parse(args[0]);
			return "";
		} catch (ParseException e) {
			return "Date " + args[0] + " Should be in dd-mm-yyyy format";
		}
	}

	public String validateRevisionNumber(String... args) {
		Optional<Document> documentInDBOptional = documentRepository.findByFileNameAndFileNumber(args[0], args[1]);

		// 3. If Revisionnumber is smaller than report to user
		if (documentInDBOptional.isPresent()) {
			Document document = documentInDBOptional.get();
			String uiRevisionNo = args[2];
			String dbRevisionNo = document.getRevisionNo();
			if (isSmaller(uiRevisionNo, dbRevisionNo)) {
				return "File Name: " + args[0] + ", File Number: " + args[1]
						+ " already has file with same Revision number. The Revision number has to be more than "
						+ dbRevisionNo;

			}
		}
		return "";
	}

	public String validateFileNumber(String... args) {
		if(StringUtils.isEmpty(args[0])) {
			return "File number can not be blank.";
		}
		Optional<Document> documentInDBOptional = documentRepository.findByFileNumber(args[0]);
		// 2. If file number is same but file name is different
		if (documentInDBOptional.isPresent()) {
			Document document = documentInDBOptional.get();
			if (!document.getFileName().equals(args[1])) {
				return "File number already exists for File name: " + document.getFileName()
						+ ". Change the File name or File number to accept.";
			}
		}
		return "";
	}

	public String validateFileName(String... args) {
		if(StringUtils.isEmpty(args[0])) {
			return "File name can not be blank.";
		}
		Optional<Document> documentInDBOptional = documentRepository.findByFileName(args[0]);
		// 1. If file name is same but file number is different
		if (documentInDBOptional.isPresent()) {
			Document document = documentInDBOptional.get();
			if (!document.getFileNumber().equals(args[1])) {
				return "File name already exists with File number: " + document.getFileNumber()
						+ ". Change the File name or File number to accept.";
			}
		}
		return "";
	}

    private Map<String, MetaDataDto> validate(String key, Map<String, Integer> headerIndexMap, List<String> row,
			String... args)
			throws NoSuchMethodException, SecurityException, IllegalAccessException, InvocationTargetException {
		Map<String, MetaDataDto> map = new HashMap<>();
		int index = headerIndexMap.get(key);
		Method method = DocumentServiceImpl.class.getMethod(Constant.METADATA_UPLOAD_VALIDATION_MAP.get(key),
				String[].class); // get method
		String errorMessageFileName = (String) method.invoke(this, (Object) args);
		MetaDataDto metadataDtoFileName = MetaDataDto.builder().errorMessage(errorMessageFileName).value(row.get(index))
				.build();
		map.put(key, metadataDtoFileName);
		return map;
	}

    @Override
    public List<Map<String, MetaDataDto>> validateMetadata(List<List<String>> rows, String userId, String userRoleName)
            throws NoSuchMethodException, SecurityException, IllegalAccessException, InvocationTargetException {
        List<Map<String, MetaDataDto>> validationResults = new ArrayList<>();
        Map<String, Integer> headerIndexMap = new HashMap<>();
        List<String> headers = rows.get(0);
        for (int i = 0; i < headers.size(); i++) {
            headerIndexMap.put(headers.get(i), i);
        }
        for (int i = 1; i < rows.size(); i++) {
            List<String> row = rows.get(i);
            Map<String, MetaDataDto> rowValidationResult = new HashMap<>();
            for (String key : Constant.METADATA_UPLOAD_VALIDATION_MAP.keySet()) {
                rowValidationResult.putAll(validate(key, headerIndexMap, row, row.get(headerIndexMap.get(key)), userId, userRoleName ));
            }
            validationResults.add(rowValidationResult);
        }
        return validationResults;

    }

    @Override
    public void processBulkZip(Long id, MultipartFile zipFile,
            Map<Long, List<DocumentDTO>> bulkStore) throws Exception {

        List<DocumentDTO> docs = bulkStore.get(id);

        if (docs == null) {
            throw new RuntimeException("Metadata not found");
        }

        Path tempDir = Files.createTempDirectory("bulk");

        // unzip
        java.util.zip.ZipInputStream zis =
                new java.util.zip.ZipInputStream(zipFile.getInputStream());

        Map<String, Path> fileMap = new HashMap<>();

        java.util.zip.ZipEntry entry;

        while ((entry = zis.getNextEntry()) != null) {

            if (!entry.isDirectory()) {

                Path filePath = tempDir.resolve(entry.getName());

                Files.createDirectories(filePath.getParent());
                Files.copy(zis, filePath, StandardCopyOption.REPLACE_EXISTING);

                fileMap.put(entry.getName(), filePath);
            }
        }

        zis.close();

        // create documents
        for (DocumentDTO dto : docs) {

            Path filePath = fileMap.get(dto.getFileName());

            if (filePath == null) {
                throw new RuntimeException(dto.getFileName() + " missing in zip");
            }

            MultipartFile file =
                    new org.springframework.mock.web.MockMultipartFile(
                            dto.getFileName(),
                            dto.getFileName(),
                            Files.probeContentType(filePath),
                            Files.newInputStream(filePath)
                    );

            saveDocument(dto, file);
        }
    }


	@Override
	public Long saveMetadata(List<SaveMetaDataDto> dto, String userId) {
		List<MetaData> metadatas = new ArrayList<>();
		for (SaveMetaDataDto saveMetaDataDto : dto) {

			Optional<Folder> folder = folderRepository.findById(saveMetaDataDto.getFolder());
			Optional<SubFolder> subFolder = subFolderRepository.findById(saveMetaDataDto.getSubfolder());
			Optional<Department> department = departmentRepository.findById(saveMetaDataDto.getDepartment());
			Optional<Status> status = statusRepository.findById(saveMetaDataDto.getCurrentstatus());

			metadatas.add(MetaData.builder().fileName(saveMetaDataDto.getFilename())
					.fileNumber(saveMetaDataDto.getFilenumber()).revisionNo(saveMetaDataDto.getRevisionno())
					.revisionDate(saveMetaDataDto.getRevisiondate()).folder(folder.get()).subFolder(subFolder.get())
					.department(department.get()).currentStatus(status.get())
					.uploadDocument(saveMetaDataDto.getUploaddocument()).projectName(saveMetaDataDto.getProjectname())
					.contractName(saveMetaDataDto.getContractname()).build());
		}
		UploadedMetaData uploadedMetaData = UploadedMetaData.builder().metadatas(metadatas).uploadedBy(userId).build();
		uploadedMetaData = uploadedMetaDataRepository.save(uploadedMetaData);

		for (MetaData metadata : metadatas) {
			metadata.setUploadedMetaData(uploadedMetaData);
			metaDataRepository.save(metadata);
		}

		return uploadedMetaData.getId();
	}

	@Override
	public Long getMetadata(String userId) {
		List<UploadedMetaData> list = uploadedMetaDataRepository.findByUserIdNotProcessed(userId);
		for (UploadedMetaData uploadMetaData : list) {
			List<MetaData> metaData = uploadMetaData.getMetadatas();
			if (metaData.get(0).getUploadedZipLocation() == null
					|| metaData.get(0).getUploadedZipLocation().isEmpty()) {
				return uploadMetaData.getId();
			}
		}
		return null;
	}

	@Override
	@Transactional
	public String saveZipFileAndCreateDocuments(Long uploadId, MultipartFile file, String userId) {
		if (file.isEmpty()) {
			throw new RuntimeException("Uploaded ZIP file is empty");
		}

		try {
			// 1. Create zipPath and extract directories
			Path zipDir = Paths.get(zipPath);
			String extractPath = zipPath + "\\extract\\" + System.currentTimeMillis();
			Path extractDir = zipDir.resolve(extractPath);

			if (!Files.exists(zipDir)) {
				Files.createDirectories(zipDir);
			}
			if (!Files.exists(extractDir)) {
				Files.createDirectories(extractDir);
			}

			// 2. Save the uploaded zip file to zipPath
			String originalFileName = file.getOriginalFilename();
			if (originalFileName == null || !originalFileName.endsWith(".zip")) {
				throw new RuntimeException("Invalid ZIP file");
			}
			String newFileName = file.getOriginalFilename().split("\\.")[0] + System.currentTimeMillis() + ".zip";

			Path zipFilePath = zipDir.resolve(newFileName);
			Files.copy(file.getInputStream(), zipFilePath, StandardCopyOption.REPLACE_EXISTING);

			// 3. Extract the ZIP to zipPath/extract
			try (ZipInputStream zipInputStream = new ZipInputStream(new FileInputStream(zipFilePath.toFile()))) {
				ZipEntry entry;
				while ((entry = zipInputStream.getNextEntry()) != null) {
					if (entry.isDirectory())
						continue;

					// Extract file
					Path extractedFilePath = extractDir.resolve(entry.getName());

					// Ensure parent directories exist
					Files.createDirectories(extractedFilePath.getParent());

					try (OutputStream outputStream = Files.newOutputStream(extractedFilePath)) {
						byte[] buffer = new byte[1024];
						int len;
						while ((len = zipInputStream.read(buffer)) > 0) {
							outputStream.write(buffer, 0, len);
						}
					}

					System.out.println("Extracted: " + extractedFilePath.toString());
					zipInputStream.closeEntry();
				}
			}

			UploadedMetaData uploadMetaData = uploadedMetaDataRepository
				    .findByIdWithMetadatas(uploadId)
				    .orElseThrow(() -> new RuntimeException("UploadedMetaData not found for id: " + uploadId));
			
			Map<String, String> fileNameAndPathMap = getFileNamePathMap(extractPath);

			for (MetaData metadata : uploadMetaData.getMetadatas()) {
				if (fileNameAndPathMap.get(metadata.getUploadDocument()) == null) {
					return metadata.getUploadDocument() + " file is missing in zip file";
				}
			}

		//	uploadMetaData.setZipFileLocation(zipPath + "\\" + newFileName);
		//	uploadedMetaDataRepository.save(uploadMetaData);

			// Update each metadata's zip location and create documents
			for (MetaData metadata : uploadMetaData.getMetadatas()) {
			    metadata.setUploadedZipLocation(zipPath + "\\" + newFileName);
			    metaDataRepository.save(metadata);

			    String filePath = fileNameAndPathMap.get(metadata.getUploadDocument());

			    FileInputStream input = new FileInputStream(filePath);
			    File fileForContentType = new File(filePath);
			    Path path = fileForContentType.toPath();
			    String contentType = Files.probeContentType(path);
			    MockMultipartFile mockFile = new MockMultipartFile(
			            "file",
			            metadata.getUploadDocument(),
			            contentType,
			            input);
			    List<MultipartFile> files = new ArrayList<>();
			    files.add(mockFile);

			    DocumentDTO documentDto = DocumentDTO.builder()
			            .fileName(metadata.getFileName())
			            .fileNumber(metadata.getFileNumber())
			            .revisionNo(metadata.getRevisionNo())
			            .revisionDate(metadata.getRevisionDate())
			            .folder(metadata.getFolder() != null ? metadata.getFolder().getName() : "")
			            .subFolder(metadata.getSubFolder() != null ? metadata.getSubFolder().getName() : "")
			            .department(metadata.getDepartment() != null ? metadata.getDepartment().getName() : "")
			            .currentStatus(metadata.getCurrentStatus() != null ? metadata.getCurrentStatus().getName() : "")
			            .projectName(metadata.getProjectName())
			            .contractName(metadata.getContractName())
			            .path(
			                (metadata.getFolder() != null ? metadata.getFolder().getName() : "")
			                + File.separator
			                + (metadata.getSubFolder() != null ? metadata.getSubFolder().getName() : "")
			            )
			            .build();

			    documentService.uploadFileWithMetaData(documentDto, files, userId);
			}
			uploadMetaData.setProcessed(Boolean.TRUE);
			uploadedMetaDataRepository.save(uploadMetaData);
		} catch (IOException e) {
			throw new RuntimeException("Failed to save or extract ZIP file", e);
		}
		return "";
	}

//	private UploadedMetaData updateUploadDataWithZipFileLocation(Long uploadId, String zipFileLocation) {
//		UploadedMetaData uploadMetaData = uploadedMetaDataRepository.getById(uploadId);
//		for (MetaData metaData : uploadMetaData.getMetadatas()) {
//			metaData.setUploadedZipLocation(zipFileLocation);
//			metaDataRepository.save(metaData);
//		}
//		return uploadMetaData;
//	}

	public static Map<String, String> getFileNamePathMap(String extractPathStr) {
		Path extractPath = Paths.get(extractPathStr);

		try (Stream<Path> stream = Files.walk(extractPath)) {
			return stream.filter(Files::isRegularFile).collect(Collectors.toMap(path -> path.getFileName().toString(), // key
																														// =
																														// file
																														// name
					path -> path.toAbsolutePath().toString(), // value = full path
					(existing, replacement) -> existing // handle duplicate file names
			));
		} catch (IOException e) {
			e.printStackTrace();
			return Map.of(); // return empty map on error
		}
	}
	
	@Override
	public List<DocumentGridDTO> getFilteredDocuments(Map<Integer, List<String>> columnFilters, int start, int length,
			User user) {

		StringBuilder sql = new StringBuilder();
		sql.append("""
					    SELECT 	d.id AS id,
				df.file_type AS fileType,
				               d.file_name AS fileName,
				               d.file_number AS fileNumber,
				               d.revision_no AS revisionNumber,
				               d.revision_date AS revisionDate,
					        d.project_name AS projectName,
				               d.contract_name AS contractName,
				                f.name AS folder,
				               s.name AS subFolder,
				               dpt.name AS department,
				               statuses.name AS status,
				               d.created_at AS createdAt,
				               d.updated_at AS updatedAt,
				               '' AS documentType,
				               df.file_path AS viewedOrDownloaded,
				               d.created_by_user as createdBy,
				               d.created_at as dateUploaded,
				               d.path AS path
					    FROM documents d
					    LEFT JOIN document_file df
					        ON d.id = df.document_id
					    LEFT JOIN send_documents sd
					        ON d.id = sd.document_id AND sd.status = 'Send'
					    LEFT JOIN documents_revision dr
					        ON dr.file_name = d.file_name AND dr.file_number = d.file_number
					    LEFT JOIN folders f on f.id = d.folder_id
				           LEFT JOIN sub_folders s on s.id = d.sub_folder_id
				           LEFT JOIN departments dpt on dpt.id = d.department_id
				           LEFT JOIN statuses statuses on statuses.id = d.status_id
					    """);
		// WHERE conditions
		List<String> whereClauses = new ArrayList<>();
		List<Object> params = new ArrayList<>();

		// Example: restrict by creator or recipient if not admin
		if (!CommonUtil.isITAdminOrSuperUser(user)) {
			whereClauses.add("(d.created_by = ? OR (sd.to_user_id = ? AND sd.status = 'Send') OR (dr.created_by = ?))");
			params.add(user.getUserId());
			params.add(user.getUserId());
			params.add(user.getUserId());
		}

		// Filter not_required
		whereClauses.add("(d.not_required IS NULL OR d.not_required = FALSE)");

		// Dynamic column filters
		filteringLogic(columnFilters, whereClauses);

		if (!whereClauses.isEmpty()) {
			sql.append(" WHERE ").append(String.join(" AND ", whereClauses));
		}

		// GROUP BY and ORDER
		sql.append(" GROUP BY d.id, d.file_name, d.file_number, df.id ").append(" ORDER BY d.updated_at DESC ")
				.append(" LIMIT ? OFFSET ?");

		params.add(length);
		params.add(start);

		Query query = entityManager.createNativeQuery(sql.toString(), "DocumentGridDTOMapping");
		// "DocumentGridDTOMapping" is a SqlResultSetMapping you define to map to
		// DocumentGridDTO

		// set parameters
		int i = 1;
		for (Object param : params) {
			query.setParameter(i++, param);
		}

		return query.getResultList();
	}

	private void filteringLogic(Map<Integer, List<String>> columnFilters, List<String> whereClauses) {
		DateTimeFormatter formatter = DateTimeFormatter.ofPattern("yyyy-MM-dd");
		for (Map.Entry<Integer, List<String>> entry : columnFilters.entrySet()) {
			Integer idx = entry.getKey();
			List<String> values = entry.getValue();
			if (values == null || values.isEmpty())
				continue;

			String column = Constant.COLUMN_INDEX_FIELD_MAP.get(idx);
			if (column == null || column.isBlank())
				continue;

			if ("revisionDate".equals(column) || "createdAt".equals(column)) {
				List<String> dateStrs = values.stream().map(v -> "'" + v + "'").toList();
				whereClauses.add(column + " IN (" + String.join(",", dateStrs) + ")");
			} else {
				whereClauses.add(column + " IN (" + values.stream().map(v -> "'" + v.replace("'", "''") + "'") // escape
																												// single
																												// quotes
						.collect(Collectors.joining(",")) + ")");
			}
		}
	}

	@Override
	public long countFilteredDocuments(Map<Integer, List<String>> columnFilters, User user) {

		StringBuilder sql = new StringBuilder();
		sql.append("""
				SELECT COUNT(DISTINCT CONCAT(d.file_name, '-', d.file_number, '-', df.id))
				FROM documents d
				LEFT JOIN document_file df
				    ON d.id = df.document_id
				LEFT JOIN send_documents sd
				    ON d.id = sd.document_id AND sd.status = 'Send'
				LEFT JOIN documents_revision dr
				    ON dr.file_name = d.file_name AND dr.file_number = d.file_number
				LEFT JOIN folders f on f.id = d.folder_id
				LEFT JOIN sub_folders s on s.id = d.sub_folder_id
				LEFT JOIN departments dpt on dpt.id = d.department_id
				LEFT JOIN statuses statuses on statuses.id = d.status_id
				""");

		// WHERE clauses
		List<String> whereClauses = new ArrayList<>();
		List<Object> params = new ArrayList<>();

		// Role-based filter
		if (!CommonUtil.isITAdminOrSuperUser(user)) {
			whereClauses.add("(d.created_by = ? OR (sd.to_user_id = ? AND sd.status = 'Send') OR dr.created_by = ?)");
			params.add(user.getUserId());
			params.add(user.getUserId());
			params.add(user.getUserId());
		}

		// Filter not_required
		whereClauses.add("(d.not_required IS NULL OR d.not_required = FALSE)");

		// Dynamic column filters
		filteringLogic(columnFilters, whereClauses);

		if (!whereClauses.isEmpty()) {
			sql.append(" WHERE ").append(String.join(" AND ", whereClauses));
		}

		Query query = entityManager.createNativeQuery(sql.toString());

		// set parameters
		int i = 1;
		for (Object param : params) {
			query.setParameter(i++, param);
		}

		Object result = query.getSingleResult();
		if (result instanceof Number) {
			return ((Number) result).longValue();
		} else {
			return 0L;
		}
	}


	@Override
	public long countAllFiles(User user) {
		String role = user.getUserRoleNameFk();

		if (!CommonUtil.isITAdminOrSuperUser(user)) {
			return documentRepository.countAllFiles(user.getUserId());
		} else {
			return documentRepository.countAllFiles();
		}
	}

}