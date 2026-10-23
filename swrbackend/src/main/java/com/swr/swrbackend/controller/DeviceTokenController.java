package com.swr.swrbackend.controller;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.swr.swrbackend.DTO.ApiResponseDTO;
import com.swr.swrbackend.DTO.DeviceTokenRequest;
import com.swr.swrbackend.rfi.dto.ErrorResponse;
import com.swr.swrbackend.service.DeviceTokenService;

import jakarta.servlet.http.HttpSession;

@RestController
@RequestMapping("/swr/device-tokens")
public class DeviceTokenController {

    private static final Logger logger = LoggerFactory.getLogger(DeviceTokenController.class);

    private final DeviceTokenService deviceTokenService;

    public DeviceTokenController(DeviceTokenService deviceTokenService) {
        this.deviceTokenService = deviceTokenService;
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody DeviceTokenRequest req,
                                      HttpSession session) {

        String userId = (String) session.getAttribute("userId");

        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(new ErrorResponse(
                            "SESSION_EXPIRED",
                            "Session has expired. Please log in again."));
        }

        deviceTokenService.registerDevice(
                userId,
                req.getFcmToken(),
                req.getPlatform(),
                req.getDeviceId());

        return ResponseEntity.ok(
                new ApiResponseDTO<>(true, "Device registered successfully"));
    }

    @PostMapping("/deactivate")
    public ResponseEntity<?> deactivateDevice(@RequestBody DeviceTokenRequest req,
                                              HttpSession session) {

        try {

            String userId = (String) session.getAttribute("userId");

            if (userId == null) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body(new ErrorResponse(
                                "SESSION_EXPIRED",
                                "Session has expired. Please log in again."));
            }

            if (req == null || req.getDeviceId() == null || req.getDeviceId().isBlank()) {
                return ResponseEntity.badRequest()
                        .body(new ErrorResponse(
                                "INVALID_DEVICE_ID",
                                "Device ID is required."));
            }

            deviceTokenService.logoutDevice(userId, req.getDeviceId());

            return ResponseEntity.ok(
                    new ApiResponseDTO<>(true, "Device deactivated successfully"));

        } catch (Exception e) {

            logger.error("Error while deactivating device", e);

            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new ErrorResponse(
                            "DEVICE_DEACTIVATION_ERROR",
                            "Unable to deactivate device"));
        }
    }
}