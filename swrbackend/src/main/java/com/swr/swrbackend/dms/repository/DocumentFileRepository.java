package com.swr.swrbackend.dms.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.swr.swrbackend.dms.entity.Document;
import com.swr.swrbackend.dms.entity.DocumentFile;


public interface DocumentFileRepository extends JpaRepository<DocumentFile, Long> {

    List<DocumentFile> findByDocument(Document document);
}
