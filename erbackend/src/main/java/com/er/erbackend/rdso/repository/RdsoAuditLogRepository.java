package com.er.erbackend.rdso.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.er.erbackend.rdso.entity.RdsoAuditLog;

public interface RdsoAuditLogRepository extends JpaRepository<RdsoAuditLog, Long> {
}
