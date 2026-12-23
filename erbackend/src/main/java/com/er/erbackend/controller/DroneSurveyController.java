package com.er.erbackend.controller;

import java.io.IOException;
import java.nio.file.Path;
import java.util.Collections;
import java.util.List;
import java.util.Map;

import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.er.erbackend.DTO.DroneSurveyRequest;
import com.er.erbackend.common.DroneSurveyException;
import com.er.erbackend.entity.User;
import com.er.erbackend.service.DroneSurveyService;

import jakarta.servlet.http.HttpSession;

@RestController
@RequestMapping("/api/drone-monitoring")
public class DroneSurveyController {

    private final DroneSurveyService service;

    public DroneSurveyController(DroneSurveyService service) {
        this.service = service;
    }

    @GetMapping("/survey-dates")
    public List<String> surveyDates(@RequestParam("projectId") String projectId, HttpSession session) {
        requireUser(session);
        return service.getSurveyDates(projectId);
    }

    @GetMapping("/locations")
    public List<String> locations(@RequestParam("projectId") String projectId, HttpSession session) {
        requireUser(session);
        return service.getLocations(projectId);
    }

    @GetMapping("/media")
    public List<Map<String, Object>> media(
            @RequestParam("projectId") String projectId,
            @RequestParam("surveyDate") String surveyDate,
            @RequestParam(value = "location", required = false) String location,
            HttpSession session) {
        requireUser(session);
        return service.getMedia(projectId, surveyDate, location);
    }

    /** Step 1 of an upload: save the form details. */
    @PostMapping("/surveys")
    public Map<String, Long> createSurvey(@RequestBody DroneSurveyRequest request, HttpSession session) {
        User user = requireUser(session);
        return Collections.singletonMap("surveyId", service.createSurvey(request, user.getUserId()));
    }

    /** Step 2 of an upload: called once for each video or photo. */
    @PostMapping("/surveys/{surveyId}/files")
    public Map<String, Long> uploadFile(@PathVariable("surveyId") long surveyId,
                                        @RequestParam("file") MultipartFile file,
                                        HttpSession session) throws IOException {
        requireUser(session);
        return Collections.singletonMap("mediaId", service.addFile(surveyId, file));
    }

    /** Streams a file. Spring answers Range requests itself, so video seeking works. */
    @GetMapping("/media/{mediaId}/content")
    public ResponseEntity<Resource> content(@PathVariable("mediaId") long mediaId, HttpSession session) {
        requireUser(session);
        Path path = service.getFile(mediaId);
        Resource resource = new FileSystemResource(path.toFile());
        return ResponseEntity.ok()
            .contentType(MediaType.parseMediaType(DroneSurveyService.contentTypeOf(path)))
            .header("X-Content-Type-Options", "nosniff")
            .body(resource);
    }

    /** Same login check as RFIController: the logged-in user is kept in the session. */
    private static User requireUser(HttpSession session) {
        User user = (User) session.getAttribute("user");
        if (user == null) {
            throw new DroneSurveyException(HttpStatus.UNAUTHORIZED, "Your session has expired. Please log in again.");
        }
        return user;
    }

    @ExceptionHandler(DroneSurveyException.class)
    public ResponseEntity<Map<String, String>> handle(DroneSurveyException e) {
        return ResponseEntity.status(e.getStatus())
            .contentType(MediaType.APPLICATION_JSON)
            .body(Collections.singletonMap("message", e.getMessage()));
    }
}
