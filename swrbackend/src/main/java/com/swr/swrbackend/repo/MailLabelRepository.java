package com.swr.swrbackend.repo;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.swr.swrbackend.entity.MailLabel;

@Repository
public interface MailLabelRepository
        extends JpaRepository<MailLabel, Long> {

    List<MailLabel> findByMailId(
        Long mailId
    );

    boolean existsByMailIdAndLabelId(
        Long mailId,
        Long labelId
    );

    void deleteByMailIdAndLabelId(
        Long mailId,
        Long labelId
    );

    List<MailLabel> findByLabelId(
        Long labelId
    );
}