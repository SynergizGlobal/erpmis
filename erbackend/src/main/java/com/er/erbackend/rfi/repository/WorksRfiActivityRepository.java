package com.er.erbackend.rfi.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.er.erbackend.rfi.entity.WorksRfiActivity;

@Repository
public interface WorksRfiActivityRepository extends JpaRepository<WorksRfiActivity, Long> {
}