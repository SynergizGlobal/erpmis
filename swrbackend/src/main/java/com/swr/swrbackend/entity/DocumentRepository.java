package com.swr.swrbackend.entity;

import java.util.ArrayList;
import java.util.List;

import jakarta.persistence.CascadeType;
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

	    @Column(name = "document_name", length = 500)
	    private String documentName;

	    @Column(name = "file_name", length = 500)
	    private String fileName;

	    @Column(name = "file_path", length = 1000)
	    private String filePath;

	    @Column(name = "category", length = 100)
	    private String category;

	    @OneToMany(
	        mappedBy = "document",
	        fetch = FetchType.LAZY
	    )
	    private List<MailRepositoryDocument> mailLinks =
	            new ArrayList<>();
	}