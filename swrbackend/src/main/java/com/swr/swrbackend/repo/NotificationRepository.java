package com.swr.swrbackend.repo;

import java.util.List;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.swr.swrbackend.entity.Notification;

import jakarta.transaction.Transactional;

@Repository
public interface NotificationRepository extends JpaRepository<Notification, Long> {

    List<Notification> findByUserIdOrderByCreatedAtDesc(String userId);

    // Paged variant used by the bell dropdown.
    List<Notification> findByUserIdOrderByCreatedAtDesc(String userId, Pageable pageable);

    List<Notification> findByUserIdAndReadFalseOrderByCreatedAtDesc(String userId);

    long countByUserIdAndReadFalse(String userId);

    @Modifying
    @Transactional
    @Query("UPDATE Notification n SET n.read = true, n.readAt = CURRENT_TIMESTAMP WHERE n.id = :id")
    void markRead(@Param("id") Long id);

    // Owner-checked: only marks the notification if it belongs to the user.
    @Modifying
    @Transactional
    @Query("UPDATE Notification n SET n.read = true, n.readAt = CURRENT_TIMESTAMP "
         + "WHERE n.id = :id AND n.userId = :userId AND n.read = false")
    int markReadForUser(@Param("id") Long id, @Param("userId") String userId);

    @Modifying
    @Transactional
    @Query("UPDATE Notification n SET n.read = true, n.readAt = CURRENT_TIMESTAMP WHERE n.userId = :userId AND n.read = false")
    void markAllRead(@Param("userId") String userId);

    @Modifying
    @Transactional
    @Query("UPDATE Notification n SET n.read = true, n.readAt = CURRENT_TIMESTAMP WHERE n.userId = :userId AND n.read = false")
    int markAllReadForUser(@Param("userId") String userId);

    @Modifying
    @Transactional
    @Query("UPDATE Notification n SET n.pushed = :pushed WHERE n.id = :id")
    void markPushed(@Param("id") Long id, @Param("pushed") boolean pushed);

    @Query(value = "SELECT * FROM notifications WHERE user_id = :userId ORDER BY created_at DESC",
           nativeQuery = true)
    List<Notification> findRecentForUser(@Param("userId") String userId);

    @Modifying
    @Transactional
    @Query("DELETE FROM Notification n WHERE n.id = :id AND n.userId = :userId")
    int deleteSingleNotification(@Param("id") Long id,
                                 @Param("userId") String userId);

    @Modifying
    @Transactional
    @Query("DELETE FROM Notification n WHERE n.userId = :userId")
    int deleteAllNotifications(@Param("userId") String userId);
}