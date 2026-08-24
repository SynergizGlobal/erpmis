package com.swr.swrbackend.rdso.entity;

import java.time.Instant;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "rdso_post")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor
public class RdsoPost {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(name = "document_id", nullable = false, length = 255)
    private Long drawingId;
    @Column(name = "user_id", nullable = false, length = 45)
    private String userId;
    @Column(name = "parent_id")
    private Long parentId;
    @Column(name = "post_type", nullable = false, length = 20)
    private String postType;
    @Column(nullable = false, columnDefinition = "text")
    private String content;
    @Column(name = "created_at", nullable = false)
    private Instant createdAt;
}
