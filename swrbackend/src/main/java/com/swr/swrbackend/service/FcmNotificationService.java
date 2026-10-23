package com.swr.swrbackend.service;

import java.util.List;
import java.util.Map;
import java.util.Set;

public interface FcmNotificationService {

    /**
     * Sends a push notification to all active devices for a single user.
     *
     * @return user IDs for which FCM accepted at least one token
     */
    Set<String> sendToUser(String userId, String title, String body, Map<String, String> data);

    /**
     * Sends a push notification to all active devices for multiple users.
     *
     * @return user IDs for which FCM accepted at least one token
     */
    Set<String> sendToUsers(List<String> userIds, String title, String body, Map<String, String> data);
}