package com.swr.swrbackend.service;

import java.util.Collection;
import java.util.Map;

public interface NotificationService {

    void notifyUser(
            String userId,
            String title,
            String body,
            String type,
            String referenceId,
            String referenceType,
            String redirectUrl,
            Map<String, String> data
    );

    void notifyUsers(
            Collection<String> userIds,
            String title,
            String body,
            String type,
            String referenceId,
            String referenceType,
            String redirectUrl,
            Map<String, String> data
    );
}
