package com.swr.swrbackend.controller;

import java.util.List;
import java.util.Map;

import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.swr.swrbackend.entity.Notification;
import com.swr.swrbackend.repo.NotificationRepository;
import com.swr.swrbackend.rfi.dto.ErrorResponse;

import jakarta.servlet.http.HttpSession;

@RestController
@RequestMapping("/swr/notifications")
public class NotificationController {

    private static final int MAX_LIMIT = 200;

    private final NotificationRepository notificationRepository;

    public NotificationController(NotificationRepository notificationRepository) {
        this.notificationRepository = notificationRepository;
    }

    private String currentUserId(HttpSession session) {
        Object value = session.getAttribute("userId");

        if (value == null || value.toString().isBlank()) {
            return null;
        }

        return value.toString().trim();
    }

    private ResponseEntity<?> sessionExpired() {
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(new ErrorResponse(
                        "SESSION_EXPIRED",
                        "Session has expired. Please log in again."));
    }

    // All notifications for the bell dropdown, newest first.
    @GetMapping
    public ResponseEntity<?> list(
            @RequestParam(defaultValue = "50") int limit,
            HttpSession session) {

        String userId = currentUserId(session);

        if (userId == null) {
            return sessionExpired();
        }

        int size = Math.max(1, Math.min(limit, MAX_LIMIT));

        List<Notification> notifications =
                notificationRepository.findByUserIdOrderByCreatedAtDesc(
                        userId, PageRequest.of(0, size));

        return ResponseEntity.ok(notifications);
    }

    // Only unread notifications.
    @GetMapping("/unread")
    public ResponseEntity<?> unread(HttpSession session) {
        String userId = currentUserId(session);

        if (userId == null) {
            return sessionExpired();
        }

        return ResponseEntity.ok(
                notificationRepository
                        .findByUserIdAndReadFalseOrderByCreatedAtDesc(userId));
    }

    // Number for the bell badge: {"count": 3}
    @GetMapping("/unread-count")
    public ResponseEntity<?> unreadCount(HttpSession session) {
        String userId = currentUserId(session);

        if (userId == null) {
            return sessionExpired();
        }

        return ResponseEntity.ok(Map.of(
                "count",
                notificationRepository.countByUserIdAndReadFalse(userId)));
    }

    @PostMapping("/{id}/read")
    public ResponseEntity<?> markRead(
            @PathVariable Long id,
            HttpSession session) {

        String userId = currentUserId(session);

        if (userId == null) {
            return sessionExpired();
        }

        return ResponseEntity.ok(Map.of(
                "updated",
                notificationRepository.markReadForUser(id, userId)));
    }

    @PostMapping("/read-all")
    public ResponseEntity<?> markAllRead(HttpSession session) {
        String userId = currentUserId(session);

        if (userId == null) {
            return sessionExpired();
        }

        return ResponseEntity.ok(Map.of(
                "updated",
                notificationRepository.markAllReadForUser(userId)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteOne(
            @PathVariable Long id,
            HttpSession session) {

        String userId = currentUserId(session);

        if (userId == null) {
            return sessionExpired();
        }

        return ResponseEntity.ok(Map.of(
                "deleted",
                notificationRepository.deleteSingleNotification(id, userId)));
    }

    @DeleteMapping
    public ResponseEntity<?> deleteAll(HttpSession session) {
        String userId = currentUserId(session);

        if (userId == null) {
            return sessionExpired();
        }

        return ResponseEntity.ok(Map.of(
                "deleted",
                notificationRepository.deleteAllNotifications(userId)));
    }
}