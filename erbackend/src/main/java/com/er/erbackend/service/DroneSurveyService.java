package com.er.erbackend.service;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeParseException;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import com.er.erbackend.DTO.DroneSurveyRequest;
import com.er.erbackend.common.DroneSurveyException;
import com.er.erbackend.repo.DroneSurveyRepository;

@Service
public class DroneSurveyService {

    private static final List<String> VIDEO_EXTENSIONS = Arrays.asList("mp4", "mov", "avi");
    private static final List<String> PHOTO_EXTENSIONS = Arrays.asList("jpg", "jpeg", "png");
    private static final ZoneId INDIA = ZoneId.of("Asia/Kolkata");

    private final DroneSurveyRepository repository;
    private final DroneVideoCompressor compressor;
    private final Path storageDir;

    public DroneSurveyService(DroneSurveyRepository repository,
                              DroneVideoCompressor compressor,
                              @Value("${drone.storage-path}") String storagePath) {
        this.repository = repository;
        this.compressor = compressor;
        this.storageDir = Paths.get(storagePath).toAbsolutePath().normalize();
    }

    public List<String> getSurveyDates(String projectId) {
        return repository.findSurveyDates(projectId);
    }

    public List<String> getLocations(String projectId) {
        return repository.findLocations(projectId);
    }

    public List<Map<String, Object>> getMedia(String projectId, String surveyDate, String location) {
        return repository.findMedia(projectId, parseDate(surveyDate), clean(location));
    }

    public Long createSurvey(DroneSurveyRequest request, String createdBy) {
        String projectId = clean(request.getProjectId());
        String location = clean(request.getLocation());
        String surveyType = clean(request.getSurveyType());
        String remarks = request.getRemarks() == null ? "" : request.getRemarks().trim();

        if (projectId.isEmpty() || projectId.length() > 50) {
            throw badRequest("Please select a project.");
        }
        if (location.isEmpty() || location.length() > 255) {
            throw badRequest("Project location is required (maximum 255 characters).");
        }
        if (surveyType.length() > 50) {
            throw badRequest("Survey type is too long.");
        }
        LocalDate surveyDate = parseDate(request.getSurveyDate());
        if (surveyDate.isAfter(LocalDate.now(INDIA))) {
            throw badRequest("Survey date cannot be in the future.");
        }

        return repository.insertSurvey(projectId, location, surveyDate,
            surveyType.isEmpty() ? "Progress Survey" : surveyType,
            remarks.isEmpty() ? null : remarks, createdBy);
    }

    /** Saves one file to disk and records it. The file type is decided by its extension. */
    public Long addFile(long surveyId, MultipartFile file) throws IOException {
        if (file.isEmpty()) {
            throw badRequest("The file is empty.");
        }
        String originalName = baseName(file.getOriginalFilename());
        String extension = extensionOf(originalName);
        String mediaType;
        if (VIDEO_EXTENSIONS.contains(extension)) {
            mediaType = "VIDEO";
        } else if (PHOTO_EXTENSIONS.contains(extension)) {
            mediaType = "PHOTO";
        } else {
            throw badRequest("Only MP4, MOV, AVI, JPG, JPEG and PNG files are allowed.");
        }
        if (!repository.surveyExists(surveyId)) {
            throw new DroneSurveyException(HttpStatus.NOT_FOUND, "Survey not found.");
        }

        // Never use the user's file name on disk: it could clash or contain "../".
        String storedName = UUID.randomUUID() + "." + extension;
        Files.createDirectories(storageDir);
        Path target = storageDir.resolve(storedName);
        Long mediaId;
        try {
            file.transferTo(target.toFile());
            mediaId = repository.insertMedia(surveyId, mediaType, originalName, storedName, file.getSize(),
                "VIDEO".equals(mediaType) ? "PROCESSING" : "NONE");
        } catch (IOException | RuntimeException e) {
            Files.deleteIfExists(target);
            throw e;
        }
        // The upload is finished here. Compression runs in the background.
        if ("VIDEO".equals(mediaType)) {
            compressor.submit(mediaId);
        }
        return mediaId;
    }

    public Path getFile(long mediaId) {
        String storedName = repository.findPlayableName(mediaId);
        Path path = storedName == null ? null : storageDir.resolve(storedName);
        if (path == null || !Files.isRegularFile(path)) {
            throw new DroneSurveyException(HttpStatus.NOT_FOUND, "File not found.");
        }
        return path;
    }

    public static String contentTypeOf(Path path) {
        switch (extensionOf(path.getFileName().toString())) {
            case "mp4": return "video/mp4";
            case "mov": return "video/quicktime";
            case "avi": return "video/x-msvideo";
            case "png": return "image/png";
            default:    return "image/jpeg";
        }
    }

    private static LocalDate parseDate(String value) {
        try {
            return LocalDate.parse(clean(value));
        } catch (DateTimeParseException e) {
            throw badRequest("Please enter a valid survey date.");
        }
    }

    /** Trims and collapses repeated spaces, so "Km  12" and "Km 12" are one location. */
    private static String clean(String value) {
        return value == null ? "" : value.trim().replaceAll("\\s+", " ");
    }

    private static String baseName(String name) {
        String base = name == null ? "" : name.substring(Math.max(name.lastIndexOf('/'), name.lastIndexOf('\\')) + 1);
        return base.length() > 255 ? base.substring(base.length() - 255) : base;
    }

    private static String extensionOf(String name) {
        return name.substring(name.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT);
    }

    private static DroneSurveyException badRequest(String message) {
        return new DroneSurveyException(HttpStatus.BAD_REQUEST, message);
    }
}
