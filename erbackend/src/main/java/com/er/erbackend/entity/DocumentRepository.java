package com.er.erbackend.entity;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonIgnore;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(
    name = "document_repository",
    schema = "dbo"
)
@Data
@NoArgsConstructor
@AllArgsConstructor
public class DocumentRepository {

	 @Id
	    @GeneratedValue(strategy = GenerationType.IDENTITY)
	    @Column(name = "id")
	    private Long id;

	    @Column(name = "document_name", length = 500, nullable = false)
	    private String documentName;

	    @Column(name = "file_name", length = 500)
	    private String fileName;

	    @Column(name = "file_path", length = 1000)
	    private String filePath;

	    @Column(name = "category", length = 100)
	    private String category;

		@Column(name = "parent_id")
		private Long parentId;

		@Column(name = "is_folder", nullable = false)
		private Boolean isFolder = false;

		@Column(name = "file_size")
		private Long fileSize;

		@Column(name = "mime_type")
		private String mimeType;

		@Column(name = "created_at")
    	private LocalDateTime createdAt;

		@Column(name = "updated_at")
		private LocalDateTime updatedAt;

		@Column(name = "owner_user_id", nullable = false, length = 100)
		private String ownerUserId;

		@JsonIgnore
		@OneToMany(mappedBy = "document", fetch = FetchType.LAZY)
		private List<MailRepositoryDocument> mailLinks = new ArrayList<>();
	}