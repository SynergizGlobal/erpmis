package com.swr.swrbackend.repo;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.swr.swrbackend.entity.MailTag;

@Repository
public interface MailTagRepository extends JpaRepository<MailTag, Long> {

    Optional<MailTag> findByTagNameIgnoreCase(String tagName);


}