package com.er.erbackend.service;

import org.springframework.stereotype.Service;
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import com.er.erbackend.DTO.PageResult;
import com.er.erbackend.DTO.ReferenceDto;
import com.er.erbackend.DTO.ReferenceNotFoundException;
import com.er.erbackend.DTO.StoredFile;
import com.er.erbackend.enums.UploadException;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
@Service
public class CodesManualsService {

	private static final Map<String, String> CONTENT_TYPES = Map.ofEntries(
            Map.entry("pdf", "application/pdf"),
            Map.entry("png", "image/png"),
            Map.entry("jpg", "image/jpeg"),
            Map.entry("jpeg", "image/jpeg"),
            Map.entry("gif", "image/gif"),
            Map.entry("webp", "image/webp"),
            Map.entry("xls", "application/vnd.ms-excel"),
            Map.entry("xlsx", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"),
            Map.entry("mp4", "video/mp4"),
            Map.entry("webm", "video/webm"),
            Map.entry("mov", "video/quicktime"),
            Map.entry("avi", "video/x-msvideo"));
	
	private static final Set<String> ALLOWED_EXTENSIONS = Set.of(
            "pdf",                                  // documents
            "png", "jpg", "jpeg", "gif", "webp",    // images
            "xls", "xlsx",                          // excel
            "mp4", "webm", "mov", "avi");           // video
 
    private static final Set<String> DISCIPLINES = Set.of(
            "Civil", "Track", "Electrical", "OHE", "Signalling", "Telecom");
 
    private static final Set<String> DOC_TYPES = Set.of(
            "RDSO Specification", "IS Code", "BIS Code", "Method Statement", "User Manual",
            "Standard Drawing", "Technical Specification", "Technical Guidelines",
            "Railway Board Circular", "Other");
    
    private static final int MAX_PAGE_SIZE = 100;
    
    private final NamedParameterJdbcTemplate jdbc;
    private final Path uploadDir;
 
    public CodesManualsService(NamedParameterJdbcTemplate jdbc,
                                     @Value("${codes-manuals.upload-dir}") String uploadDir) throws IOException {
        this.jdbc = jdbc;
        this.uploadDir = Paths.get(uploadDir).toAbsolutePath().normalize();
        Files.createDirectories(this.uploadDir);
    }
   
    
    public PageResult<ReferenceDto> search(String search, String type, String discipline,
            String sort, int page, int size) {

            page = Math.max(page, 1);
           size = Math.min(Math.max(size, 1), MAX_PAGE_SIZE);

        // build WHERE with only the filters that were sent
        StringBuilder where = new StringBuilder(" WHERE 1 = 1");
        MapSqlParameterSource params = new MapSqlParameterSource();

        if (hasValue(search)) {
        where.append(" AND (title ILIKE :search OR reference_number ILIKE :search)");
        params.addValue("search", "%" + escapeLike(search.trim()) + "%");
                                                                             }
                       if (hasValue(type)) {
                       where.append(" AND document_type = :type");
                        params.addValue("type", type.trim());
                         }
                        if (hasValue(discipline)) {
                    where.append(" AND discipline = :discipline");
               params.addValue("discipline", discipline.trim());
                    }

// total rows for the pager
Long total = jdbc.queryForObject(
"SELECT COUNT(*) FROM codes_manuals" + where, params, Long.class);
long totalElements = total == null ? 0 : total;
int totalPages = (int) Math.ceil(totalElements / (double) size);

// sort comes from a fixed list, never straight from the request
String orderBy = "title_desc".equalsIgnoreCase(sort)
? " ORDER BY LOWER(title) DESC, id DESC"
: " ORDER BY LOWER(title) ASC, id ASC";

params.addValue("limit", size);
params.addValue("offset", (long) (page - 1) * size);

List<ReferenceDto> items = jdbc.query(
"SELECT id, title, reference_number, discipline, document_type, original_file_name "
+ "FROM codes_manuals" + where + orderBy
+ " LIMIT :limit OFFSET :offset",
params,
(rs, rowNum) -> new ReferenceDto(
rs.getLong("id"),
rs.getString("title"),
rs.getString("reference_number"),
rs.getString("discipline"),
rs.getString("document_type"),
rs.getString("original_file_name")));

return new PageResult<>(items, page, size, totalElements, totalPages);
}
 
    private boolean hasValue(String value) {
        return value != null && !value.isBlank() && !"All".equalsIgnoreCase(value.trim());
    }
 
    // so that a typed % or _ is searched as normal text
    private String escapeLike(String value) {
        return value.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
    }
    /** Validates, saves the file on disk, saves the details in DB. Returns the new id. */
    public Long upload(String title, String referenceNumber, String discipline,
                       String documentType, MultipartFile file) {
 
        title = clean(title);
        referenceNumber = clean(referenceNumber);
 
        // 1. validate fields
        if (title.isEmpty()) throw new UploadException("Title is required.");
        if (title.length() > 500) throw new UploadException("Title is too long (max 500 characters).");
        if (referenceNumber.isEmpty()) throw new UploadException("Reference Number is required.");
        if (referenceNumber.length() > 100) throw new UploadException("Reference Number is too long (max 100 characters).");
        if (!DISCIPLINES.contains(discipline)) throw new UploadException("Invalid Discipline.");
        if (!DOC_TYPES.contains(documentType)) throw new UploadException("Invalid Document Type.");
 
        // 2. validate file
        if (file == null || file.isEmpty()) throw new UploadException("Please select a file.");
        String originalName = StringUtils.getFilename(StringUtils.cleanPath(
                file.getOriginalFilename() == null ? "" : file.getOriginalFilename()));
        if (originalName == null || originalName.isBlank()) throw new UploadException("Invalid file name.");
        if (originalName.length() > 255) throw new UploadException("File name is too long.");
 
        String ext = extensionOf(originalName);
        if (!ALLOWED_EXTENSIONS.contains(ext)) {
            throw new UploadException("File type not allowed. Allowed: " + String.join(", ", ALLOWED_EXTENSIONS) + ".");
        }
 
        // 3. duplicate reference number
        Integer count = jdbc.queryForObject(
                "SELECT COUNT(*) FROM codes_manuals WHERE LOWER(reference_number) = LOWER(:ref)",
                new MapSqlParameterSource("ref", referenceNumber), Integer.class);
        if (count != null && count > 0) {
            throw new UploadException("Reference Number already exists: " + referenceNumber);
        }
 
        // 4. save file on disk (random name, so the user's file name is never used as a path)
        String storedName = UUID.randomUUID() + "." + ext;
        Path target = uploadDir.resolve(storedName);
        try (InputStream in = file.getInputStream()) {
            Files.copy(in, target);
        } catch (IOException e) {
            throw new UploadException("Could not save the file. Please try again.");
        }
 
        // 5. save details in DB (remove the file again if the insert fails)
        try {
            KeyHolder keys = new GeneratedKeyHolder();
            jdbc.update(
                    "INSERT INTO codes_manuals "
                            + "(title, reference_number, discipline, document_type, "
                            + " original_file_name, stored_file_name, content_type, file_size) "
                            + "VALUES (:title, :refNo, :discipline, :docType, "
                            + " :originalName, :storedName, :contentType, :size)",
                    new MapSqlParameterSource()
                            .addValue("title", title)
                            .addValue("refNo", referenceNumber)
                            .addValue("discipline", discipline)
                            .addValue("docType", documentType)
                            .addValue("originalName", originalName)
                            .addValue("storedName", storedName)
                            .addValue("contentType", file.getContentType())
                            .addValue("size", file.getSize()),
                    keys, new String[]{"id"});
            return keys.getKey() == null ? null : keys.getKey().longValue();
        } catch (RuntimeException e) {
            try {
                Files.deleteIfExists(target);
            } catch (IOException ignored) {
                // nothing more to do
            }
            if (e instanceof DuplicateKeyException) {
                throw new UploadException("Reference Number already exists: " + referenceNumber);
            }
            throw e;
        }
    }
 
    private String clean(String value) {
        return value == null ? "" : value.trim();
    }
 
    private String extensionOf(String fileName) {
        int dot = fileName.lastIndexOf('.');
        return dot < 0 ? "" : fileName.substring(dot + 1).toLowerCase();
    }
    
    
    public StoredFile load(Long id) {
        Map<String, Object> row;
        try {
            row = jdbc.queryForMap(
                    "SELECT original_file_name, stored_file_name FROM codes_manuals WHERE id = :id",
                    new MapSqlParameterSource("id", id));
        } catch (EmptyResultDataAccessException e) {
            throw new ReferenceNotFoundException("Reference not found.");
        }
 
        String originalName = (String) row.get("original_file_name");
        String storedName = (String) row.get("stored_file_name");
 
        Path path = uploadDir.resolve(storedName).normalize();
        if (!path.startsWith(uploadDir) || !Files.isReadable(path)) {
            throw new ReferenceNotFoundException("File not found on the server.");
        }
 
        String ext = storedName.substring(storedName.lastIndexOf('.') + 1).toLowerCase();
        MediaType mediaType = MediaType.parseMediaType(
                CONTENT_TYPES.getOrDefault(ext, "application/octet-stream"));
 
        return new StoredFile(new FileSystemResource(path), originalName, mediaType);
    }
	
}