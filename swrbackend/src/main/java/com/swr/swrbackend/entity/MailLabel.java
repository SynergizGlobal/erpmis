package com.swr.swrbackend.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import com.fasterxml.jackson.annotation.JsonIgnore;

@Entity
@Table(
    name = "mail_label",
    schema = "dbo",
    uniqueConstraints = {
        @UniqueConstraint(
            name = "UQ_mail_label_mail_label",
            columnNames = {"mail_id", "label_id"}
        )
    }
)
@Data
@NoArgsConstructor
@AllArgsConstructor
public class MailLabel {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
        name = "mail_id",
        nullable = false
    )
    private Mail mail;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
        name = "label_id",
        nullable = false
    )
    private Label label;

    public MailLabel(Mail mail, Label label) {
        this.mail = mail;
        this.label = label;
    }
}