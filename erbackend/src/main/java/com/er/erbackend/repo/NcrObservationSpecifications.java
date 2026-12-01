package com.er.erbackend.repo;

import com.er.erbackend.entity.NcrObservation;
import com.er.erbackend.enums.NcrStatus;
import com.er.erbackend.enums.NcrType;
import com.er.erbackend.enums.Severity;
import org.springframework.data.jpa.domain.Specification;

/** Dynamic filters for the NCR / Observation register grid. */
public final class NcrObservationSpecifications {

    private NcrObservationSpecifications() {}

    public static Specification<NcrObservation> contractId(String contractId) {
        return (root, query, cb) -> (contractId == null || contractId.isBlank()) ? null : cb.equal(root.get("contractId"), contractId);
    }

    public static Specification<NcrObservation> projectId(String projectId) {
        return (root, query, cb) -> (projectId == null || projectId.isBlank()) ? null : cb.equal(root.get("projectId"), projectId);
    }

    public static Specification<NcrObservation> ncrType(String type) {
        return (root, query, cb) -> {
            if (type == null || type.isBlank() || type.equalsIgnoreCase("ALL")) return null;
            return cb.equal(root.get("ncrType"), NcrType.valueOf(type.toUpperCase()));
        };
    }

    public static Specification<NcrObservation> severity(String severity) {
        return (root, query, cb) -> {
            if (severity == null || severity.isBlank() || severity.equalsIgnoreCase("ALL")) return null;
            return cb.equal(root.get("severity"), Severity.valueOf(severity.toUpperCase()));
        };
    }

    public static Specification<NcrObservation> status(String status) {
        return (root, query, cb) -> {
            if (status == null || status.isBlank() || status.equalsIgnoreCase("ALL")) return null;
            return cb.equal(root.get("status"), NcrStatus.valueOf(status.toUpperCase()));
        };
    }
}