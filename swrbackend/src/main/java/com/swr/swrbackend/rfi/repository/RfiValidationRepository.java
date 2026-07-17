package com.swr.swrbackend.rfi.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.swr.swrbackend.rfi.entity.RfiValidation;

@Repository
public interface RfiValidationRepository extends JpaRepository<RfiValidation, Long> {
}
