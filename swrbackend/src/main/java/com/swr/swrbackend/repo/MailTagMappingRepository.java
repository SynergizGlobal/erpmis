package com.swr.swrbackend.repo;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.swr.swrbackend.entity.MailTagMapping;

public interface MailTagMappingRepository
        extends JpaRepository<MailTagMapping, Long> {

    List<MailTagMapping> findByMailId(Long mailId);

    boolean existsByMailIdAndTagId(
            Long mailId,
            Long tagId
    );

    void deleteByMailId(Long mailId);
}