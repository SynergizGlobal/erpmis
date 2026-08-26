package com.swr.swrbackend.repo;

import com.swr.swrbackend.entity.DocumentRepository;

import org.springframework.data.jpa.repository.JpaRepository;

public interface DocumentRepositoryRepository
        extends JpaRepository<
                DocumentRepository,
                Long
        > {
}
