package com.er.erbackend.dms.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.er.erbackend.dms.entity.Document;
import com.er.erbackend.dms.entity.DocumentFile;


public interface DocumentFileRepository extends JpaRepository<DocumentFile, Long> {

    List<DocumentFile> findByDocument(Document document);
}
