package com.swr.swrbackend.service;

import java.sql.Timestamp;

import org.springframework.stereotype.Service;

import com.swr.swrbackend.entity.UserDeviceToken;
import com.swr.swrbackend.repo.UserDeviceTokenRepository;

import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class DeviceTokenServiceImpl implements DeviceTokenService {

    private final UserDeviceTokenRepository tokenRepo;

    @Override
    @Transactional
    public void registerDevice(
            String userId,
            String fcmToken,
            String platform,
            String deviceId) {

        UserDeviceToken.Platform devicePlatform =
                UserDeviceToken.Platform.valueOf(platform.toLowerCase());

        tokenRepo.upsertToken(
                userId,
                fcmToken,
                devicePlatform.name(),
                deviceId
        );
    }

    @Override
    @Transactional
    public void logoutDevice(String userId, String deviceId) {
        tokenRepo.deactivateDevice(userId, deviceId);
    }

    @Override
    @Transactional
    public void logoutAllDevices(String userId) {
        tokenRepo.deactivateAllForUser(userId);
    }
}
