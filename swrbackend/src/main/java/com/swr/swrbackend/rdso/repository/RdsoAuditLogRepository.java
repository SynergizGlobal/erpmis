package com.swr.swrbackend.rdso.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.swr.swrbackend.rdso.entity.RdsoAuditLog;

public interface RdsoAuditLogRepository extends JpaRepository<RdsoAuditLog, Long> {
}
