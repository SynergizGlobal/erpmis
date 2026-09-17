package com.swr.swrbackend.repo;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.swr.swrbackend.entity.Label;

@Repository
public interface LabelRepository
        extends JpaRepository<Label, Long> {

    Optional<Label> findByNameIgnoreCase(String name);

    boolean existsByNameIgnoreCase(String name);

    List<Label> findAllByOrderByNameAsc();
}