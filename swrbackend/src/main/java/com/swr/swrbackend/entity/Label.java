package com.swr.swrbackend.entity;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(
    name = "mail_label_master",
    schema = "dbo"
)
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Label {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    @Column(
        name = "name",
        length = 100,
        nullable = false,
        unique = true
    )
    private String name;

    @Column(
        name = "color",
        length = 30
    )
    private String color;

    @Column(
        name = "created_at",
        nullable = false
    )
    private LocalDateTime createdAt;

    public Label(String name, String color) {
        this.name = name;
        this.color = color;
        this.createdAt = LocalDateTime.now();
    }
}