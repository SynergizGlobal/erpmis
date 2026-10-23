package com.swr.swrbackend.repo;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.swr.swrbackend.entity.UserDeviceToken;

import jakarta.transaction.Transactional;

@Repository
public interface UserDeviceTokenRepository extends JpaRepository<UserDeviceToken, Long> {

    Optional<UserDeviceToken> findByUserIdAndDeviceId(String userId, String deviceId);

    List<UserDeviceToken> findByUserIdAndActiveTrue(String userId);

    @Query("SELECT t FROM UserDeviceToken t WHERE t.userId IN :userIds AND t.active = true")
    List<UserDeviceToken> findActiveTokensForUsers(@Param("userIds") List<String> userIds);

    // Native query variant, if you prefer raw SQL / need DB-specific upsert
 // PostgreSQL upsert
    @Modifying
    @Transactional
    @Query(value = """
        INSERT INTO user_device_tokens
            (user_id, fcm_token, platform, device_id, is_active, last_seen_at, created_at)
        VALUES
            (:userId, :fcmToken, :platform, :deviceId, TRUE, NOW(), NOW())
        ON CONFLICT (user_id, device_id)
        DO UPDATE SET
            fcm_token = EXCLUDED.fcm_token,
            platform = EXCLUDED.platform,
            is_active = TRUE,
            last_seen_at = NOW()
        """, nativeQuery = true)
    void upsertToken(
            @Param("userId") String userId,
            @Param("fcmToken") String fcmToken,
            @Param("platform") String platform,
            @Param("deviceId") String deviceId
    );

    @Modifying
    @Transactional
    @Query("UPDATE UserDeviceToken t SET t.active = false WHERE t.userId = :userId AND t.deviceId = :deviceId")
    void deactivateDevice(@Param("userId") String userId, @Param("deviceId") String deviceId);

    @Modifying
    @Transactional
    @Query("UPDATE UserDeviceToken t SET t.active = false WHERE t.userId = :userId")
    void deactivateAllForUser(@Param("userId") String userId);

    @Modifying
    @Transactional
    @Query("UPDATE UserDeviceToken t SET t.active = false WHERE t.fcmToken = :token")
    void deactivateByToken(@Param("token") String token);
}
