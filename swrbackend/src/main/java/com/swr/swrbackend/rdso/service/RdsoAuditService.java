package com.swr.swrbackend.rdso.service;

import java.time.Instant;
import java.util.Map;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.swr.swrbackend.rdso.entity.RdsoAuditLog;
import com.swr.swrbackend.rdso.repository.RdsoAuditLogRepository;

@Service
public class RdsoAuditService {
	private final RdsoAuditLogRepository repository;
	private final ObjectMapper objectMapper;

	public RdsoAuditService(RdsoAuditLogRepository repository, ObjectMapper objectMapper) {
		this.repository = repository;
		this.objectMapper = objectMapper;
	}

	@Transactional(propagation = Propagation.REQUIRES_NEW)
	public void record(String actor, String action, String targetType, String targetId, Map<String, Object> metadata) {
		var row = new RdsoAuditLog();
		row.setActorUserId(actor);
		row.setAction(action);
		row.setTargetType(targetType);
		row.setTargetId(targetId);
		row.setCreatedAt(Instant.now());
		if (metadata != null && !metadata.isEmpty()) {
			try {
				row.setMetadata(objectMapper.writeValueAsString(metadata));
			} catch (JsonProcessingException e) {
				row.setMetadata("{}");
			}
		}
		repository.save(row);
	}
}
