package com.er.erbackend.entity;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import com.er.erbackend.DTO.MailPriority;
import com.er.erbackend.DTO.MailStatus;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "mail", schema = "dbo")
@Data
@AllArgsConstructor
@NoArgsConstructor
public class Mail {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "subject", length = 255)
    private String subject;

    @Column(name = "body", columnDefinition = "TEXT")
    private String body;

    @Column(name = "sender_id_fk", length = 45, nullable = false)
    private String senderId;

    @Enumerated(EnumType.STRING)
    @Column(name = "status")
    private MailStatus status;

    @Column(name = "draft")
    private Boolean draft = false;

    @Column(name = "starred")
    private Boolean starred = false;

    @Column(name = "archived")
    private Boolean archived = false;

    @Column(name = "deleted")
    private Boolean deleted = false;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @Column(name = "sent_at")
    private LocalDateTime sentAt;
    
    @Column(name = "reference_id", length = 100)
    private String referenceId;

    @Column(name = "category", length = 100)
    private String category;

    @Column(name = "required_response")
    private Boolean requiredResponse = false;

    @Column(name = "target_response_date")
    private LocalDate targetResponseDate;

    @Enumerated(EnumType.STRING)
    @Column(name = "priority", length = 20)
    private MailPriority priority = MailPriority.NORMAL;

    
    @Column(name = "parent_mail_id")
    private Long parentMailId;
    
    @Column(name = "thread_id")
    private Long threadId;
    
    @Column(name = "correspondence_letter_no", length = 150)
    private String correspondenceLetterNo;
    
    @Column(name = "contract_short_name", length = 100)
    private String contractShortName;
    @Column(name = "project_id_fk", length = 15)
    private String projectId;
    
    @Column(name = "contract_id_fk", length = 50)
    private String contractId;
    
    
    

    @Enumerated(EnumType.STRING)
    @Column(name = "mail_action", length = 20)
    private com.er.erbackend.DTO.MailAction mailAction;
    @PrePersist
    protected void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
    }

    @OneToMany(
        mappedBy = "mail",
        cascade = CascadeType.ALL,
        orphanRemoval = true,
        fetch = FetchType.LAZY
    )
    private List<MailRepositoryDocument> repositoryDocuments =
            new ArrayList<>();
    
    @OneToMany(
    	    mappedBy = "mail",
    	    cascade = CascadeType.ALL,
    	    orphanRemoval = true,
    	    fetch = FetchType.LAZY
    	)
    	private List<MailLinkedDocument> linkedDocuments =
    	        new ArrayList<>();
	
}