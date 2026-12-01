package com.er.erbackend.repo;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.er.erbackend.entity.MailTag;

@Repository
public interface MailTagRepository extends JpaRepository<MailTag, Long> {

    Optional<MailTag> findByTagNameIgnoreCase(String tagName);


}