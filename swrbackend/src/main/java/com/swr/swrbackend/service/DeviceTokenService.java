package com.swr.swrbackend.service;

public interface DeviceTokenService {
    void registerDevice(String userId, String fcmToken, String platform, String deviceId);
    void logoutDevice(String userId, String deviceId);
    void logoutAllDevices(String userId);
}
