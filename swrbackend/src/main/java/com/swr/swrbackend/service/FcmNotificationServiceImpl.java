package com.swr.swrbackend.service;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import com.google.firebase.messaging.BatchResponse;
import com.google.firebase.messaging.FirebaseMessaging;
import com.google.firebase.messaging.MessagingErrorCode;
import com.google.firebase.messaging.MulticastMessage;
import com.google.firebase.messaging.SendResponse;
import com.swr.swrbackend.entity.UserDeviceToken;
import com.swr.swrbackend.repo.UserDeviceTokenRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class FcmNotificationServiceImpl implements FcmNotificationService {

    private static final Logger log =
            LoggerFactory.getLogger(FcmNotificationServiceImpl.class);

    private final UserDeviceTokenRepository tokenRepo;

    @Override
    public Set<String> sendToUser(
            String userId,
            String title,
            String body,
            Map<String, String> data) {

        if (userId == null || userId.isBlank()) {
            log.warn("FCM notification skipped: userId is blank");
            return new HashSet<>();
        }

        try {
            List<UserDeviceToken> tokens =
                    tokenRepo.findByUserIdAndActiveTrue(userId);

            return sendToTokens(tokens, title, body, data);

        } catch (Exception e) {
            log.error(
                    "Failed to process FCM notification for user: {}",
                    userId,
                    e);
            return new HashSet<>();
        }
    }

    @Override
    public Set<String> sendToUsers(
            List<String> userIds,
            String title,
            String body,
            Map<String, String> data) {

        if (userIds == null || userIds.isEmpty()) {
            return new HashSet<>();
        }

        try {
            List<String> validUserIds = userIds.stream()
                    .filter(id -> id != null && !id.isBlank())
                    .distinct()
                    .collect(Collectors.toList());

            if (validUserIds.isEmpty()) {
                log.warn("FCM notification skipped: no valid user IDs");
                return new HashSet<>();
            }

            List<UserDeviceToken> tokens =
                    tokenRepo.findActiveTokensForUsers(validUserIds);

            if (tokens == null || tokens.isEmpty()) {
                log.warn("No active FCM tokens found for users {}", validUserIds);
            }

            return sendToTokens(tokens, title, body, data);

        } catch (Exception e) {
            log.error("Failed to process FCM notifications for users", e);
            return new HashSet<>();
        }
    }

    /**
     * Sends to the given tokens and returns the user IDs for which FCM
     * accepted at least one token.
     */
    private Set<String> sendToTokens(
            List<UserDeviceToken> tokens,
            String title,
            String body,
            Map<String, String> data) {

        Set<String> deliveredUserIds = new HashSet<>();

        if (tokens == null || tokens.isEmpty()) {
            log.debug("No active FCM tokens found");
            return deliveredUserIds;
        }

        // token string -> users that own it
        Map<String, Set<String>> tokenToUsers = new LinkedHashMap<>();

        for (UserDeviceToken deviceToken : tokens) {
            String fcmToken = deviceToken.getFcmToken();

            if (fcmToken == null || fcmToken.isBlank()) {
                continue;
            }

            tokenToUsers
                    .computeIfAbsent(fcmToken, k -> new HashSet<>())
                    .add(deviceToken.getUserId());
        }

        if (tokenToUsers.isEmpty()) {
            log.debug("No valid FCM tokens available for sending");
            return deliveredUserIds;
        }

        List<String> tokenStrings = new ArrayList<>(tokenToUsers.keySet());

        /*
         * Build a safe data payload.
         * FCM data payload values must be strings and cannot be null.
         */
        Map<String, String> safeData = new HashMap<>();

        if (data != null) {
            data.forEach((key, value) -> {
                if (key != null && !key.isBlank() && value != null) {
                    safeData.put(key, value);
                }
            });
        }

        if (title != null) {
            safeData.put("title", title);
        }

        if (body != null) {
            safeData.put("body", body);
        }

        /*
         * Data-only messages in batches of at most 500 tokens.
         * Do not call setNotification(): the service worker displays
         * the notification with the custom logo and click behavior.
         */
        for (List<String> batch : partition(tokenStrings, 500)) {
            try {
                MulticastMessage message = MulticastMessage.builder()
                        .putAllData(safeData)
                        .addAllTokens(batch)
                        .build();

                BatchResponse response =
                        FirebaseMessaging.getInstance()
                                .sendEachForMulticast(message);

                List<String> acceptedTokens = handleResponse(response, batch);

                for (String acceptedToken : acceptedTokens) {
                    Set<String> owners = tokenToUsers.get(acceptedToken);

                    if (owners != null) {
                        deliveredUserIds.addAll(owners);
                    }
                }

                log.info(
                        "FCM batch processed. Total tokens: {}, Successful: {}, Failed: {}",
                        batch.size(),
                        response.getSuccessCount(),
                        response.getFailureCount());

            } catch (Exception e) {
                // Notification failures must not interrupt the business
                // workflow or prevent sending subsequent batches.
                log.error(
                        "FCM batch send failed. Batch size: {}",
                        batch.size(),
                        e);
            }
        }

        return deliveredUserIds;
    }

    /**
     * Logs per-token results, deactivates unregistered tokens, and
     * returns the tokens FCM accepted.
     */
    private List<String> handleResponse(
            BatchResponse response,
            List<String> tokens) {

        List<String> acceptedTokens = new ArrayList<>();

        if (response == null || response.getResponses() == null) {
            log.warn("FCM response is empty; unable to process token results");
            return acceptedTokens;
        }

        List<SendResponse> responses = response.getResponses();

        for (int i = 0; i < responses.size() && i < tokens.size(); i++) {
            SendResponse sendResponse = responses.get(i);
            String token = tokens.get(i);

            if (sendResponse.isSuccessful()) {
                acceptedTokens.add(token);

                // Compare this tail with the "[FCM] Token tail" in the browser console.
                log.info(
                        "FCM accepted token ending {} (messageId {})",
                        tokenTail(token),
                        sendResponse.getMessageId());
                continue;
            }

            if (sendResponse.getException() == null) {
                continue;
            }

            MessagingErrorCode errorCode =
                    sendResponse.getException().getMessagingErrorCode();

            log.warn(
                    "FCM send failed for token ending {}. Error code: {}",
                    tokenTail(token),
                    errorCode);

            // Deactivate tokens that Firebase confirms are no longer registered.
            if (errorCode == MessagingErrorCode.UNREGISTERED) {
                try {
                    tokenRepo.deactivateByToken(token);

                    log.info("Deactivated an unregistered FCM token");

                } catch (Exception e) {
                    log.error(
                            "Failed to deactivate an unregistered FCM token",
                            e);
                }
            }
        }

        return acceptedTokens;
    }

    private String tokenTail(String token) {
        if (token == null) {
            return "null";
        }

        return token.length() > 12
                ? token.substring(token.length() - 12)
                : token;
    }

    private <T> List<List<T>> partition(List<T> list, int size) {

        List<List<T>> result = new ArrayList<>();

        if (list == null || list.isEmpty() || size <= 0) {
            return result;
        }

        for (int i = 0; i < list.size(); i += size) {
            result.add(
                    list.subList(i, Math.min(i + size, list.size())));
        }

        return result;
    }
}