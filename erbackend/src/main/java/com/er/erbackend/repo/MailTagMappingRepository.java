package com.er.erbackend.repo;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.er.erbackend.entity.MailTagMapping;

public interface MailTagMappingRepository
        extends JpaRepository<MailTagMapping, Long> {

    List<MailTagMapping> findByMailId(Long mailId);

    boolean existsByMailIdAndTagId(
            Long mailId,
            Long tagId
    );

    void deleteByMailId(Long mailId);
}