package com.swr.swrbackend.service;

import java.sql.Timestamp;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.swr.swrbackend.entity.Notification;
import com.swr.swrbackend.repo.NotificationRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class NotificationServiceImpl implements NotificationService {

    private static final Logger log =
            LoggerFactory.getLogger(NotificationServiceImpl.class);

    private final NotificationRepository notificationRepository;
    private final FcmNotificationService fcmNotificationService;

    @Override
    public void notifyUser(
            String userId,
            String title,
            String body,
            String type,
            String referenceId,
            String referenceType,
            String redirectUrl,
            Map<String, String> data) {

        if (userId == null || userId.isBlank()) {
            log.warn("Notification skipped: userId is blank");
            return;
        }

        notifyUsers(
                List.of(userId),
                title,
                body,
                type,
                referenceId,
                referenceType,
                redirectUrl,
                data
        );
    }

    @Override
    @Transactional
    public void notifyUsers(
            Collection<String> userIds,
            String title,
            String body,
            String type,
            String referenceId,
            String referenceType,
            String redirectUrl,
            Map<String, String> data) {

        if (userIds == null || userIds.isEmpty()) {
            return;
        }

        // Remove blank and duplicate user IDs.
        Set<String> recipients = userIds.stream()
                .filter(id -> id != null && !id.isBlank())
                .map(String::trim)
                .filter(id -> !id.isEmpty())
                .collect(Collectors.toCollection(LinkedHashSet::new));

        if (recipients.isEmpty()) {
            return;
        }

        Timestamp now = new Timestamp(System.currentTimeMillis());

        // Create one in-app notification per recipient (this is what the bell shows).
        List<Notification> notifications = recipients.stream()
                .map(userId -> {
                    Notification notification = new Notification();

                    notification.setUserId(userId);
                    notification.setTitle(title);
                    notification.setBody(body);
                    notification.setType(type);
                    notification.setReferenceId(referenceId);
                    notification.setReferenceType(referenceType);
                    notification.setRedirectUrl(redirectUrl);
                    notification.setRead(false);
                    notification.setPushed(false);
                    notification.setCreatedAt(now);

                    return notification;
                })
                .collect(Collectors.toList());

        // Save in-app notifications first.
        List<Notification> savedNotifications =
                notificationRepository.saveAll(notifications);

        // Prepare the FCM data payload (all keys and values must be strings).
        Map<String, String> fcmData = new HashMap<>();

        if (data != null) {
            data.forEach((key, value) -> {
                if (key != null && !key.isBlank() && value != null) {
                    fcmData.put(key, value);
                }
            });
        }

        if (title != null) {
            fcmData.put("title", title);
        }

        if (body != null) {
            fcmData.put("body", body);
        }

        if (type != null) {
            fcmData.put("type", type);
        }

        if (referenceId != null) {
            fcmData.put("referenceId", referenceId);
        }

        if (referenceType != null) {
            fcmData.put("referenceType", referenceType);
        }

        if (redirectUrl != null) {
            fcmData.put("redirectUrl", redirectUrl);
        }

        // One FCM payload is shared across recipients, so include
        // notificationId only when there is exactly one saved notification.
        if (savedNotifications != null
                && savedNotifications.size() == 1
                && savedNotifications.get(0).getId() != null) {

            fcmData.put(
                    "notificationId",
                    savedNotifications.get(0).getId().toString()
            );
        }

        // Send push notifications, then mark as pushed only the
        // notifications whose user FCM actually accepted a token for.
        try {
            Set<String> pushedUserIds = fcmNotificationService.sendToUsers(
                    new ArrayList<>(recipients),
                    title,
                    body,
                    fcmData
            );

            if (pushedUserIds != null
                    && !pushedUserIds.isEmpty()
                    && savedNotifications != null) {

                for (Notification saved : savedNotifications) {
                    if (saved.getId() != null
                            && pushedUserIds.contains(saved.getUserId())) {

                        notificationRepository.markPushed(saved.getId(), true);
                    }
                }
            }

        } catch (Exception e) {
            // Keep saved in-app notifications even if push sending fails.
            log.error(
                    "Failed to initiate push notifications for type {} "
                            + "and reference {}",
                    type,
                    referenceId,
                    e
            );
        }
    }
}