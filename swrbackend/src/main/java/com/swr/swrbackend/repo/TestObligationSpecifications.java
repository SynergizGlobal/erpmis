package com.swr.swrbackend.repo;

import com.swr.swrbackend.entity.TestObligation;
import com.swr.swrbackend.enums.ContractorStatus;
import com.swr.swrbackend.enums.EngineerStatus;
import org.springframework.data.jpa.domain.Specification;

import java.time.LocalDate;

/**
 * Dynamic filter predicates for the Quality Test Register grid, one per
 * filter-bar control (Project / Section / Contract / Material / Test Status /
 * Date Range). Combined with Specification.where(...).and(...) in the service
 * so any subset of filters can be null/absent.
 */
public final class TestObligationSpecifications {

    private TestObligationSpecifications() {}

    public static Specification<TestObligation> projectId(String projectId) {
        return (root, query, cb) -> projectId == null ? null : cb.equal(root.get("projectId"), projectId);
    }

    public static Specification<TestObligation> sectionId(Long sectionId) {
        return (root, query, cb) -> sectionId == null ? null : cb.equal(root.get("sectionId"), sectionId);
    }

    public static Specification<TestObligation> contractId(String contractId) {
        return (root, query, cb) -> contractId == null ? null : cb.equal(root.get("contractId"), contractId);
    }

    public static Specification<TestObligation> materialCode(String materialCode) {
        return (root, query, cb) -> materialCode == null ? null : cb.equal(root.get("materialCode"), materialCode);
    }

    /**
     * "Test Status" filter in the UI is a single dropdown that maps onto either
     * ContractorStatus or EngineerStatus — matches whichever one the value belongs to.
     */
    public static Specification<TestObligation> testStatus(String status) {
        return (root, query, cb) -> {
            if (status == null || status.isBlank() || status.equalsIgnoreCase("ALL")) return null;
            try {
                ContractorStatus cs = ContractorStatus.valueOf(status.toUpperCase());
                return cb.equal(root.get("contractorStatus"), cs);
            } catch (IllegalArgumentException ignored) {
                // not a contractor status - fall through
            }
            try {
                EngineerStatus es = EngineerStatus.valueOf(status.toUpperCase());
                return cb.equal(root.get("engineerStatus"), es);
            } catch (IllegalArgumentException ignored) {
                return null;
            }
        };
    }

    public static Specification<TestObligation> requiredByDateFrom(LocalDate from) {
        return (root, query, cb) -> from == null ? null : cb.greaterThanOrEqualTo(root.get("requiredByDate"), from);
    }

    public static Specification<TestObligation> requiredByDateTo(LocalDate to) {
        return (root, query, cb) -> to == null ? null : cb.lessThanOrEqualTo(root.get("requiredByDate"), to);
    }

    public static Specification<TestObligation> searchText(String q) {
        return (root, query, cb) -> {
            if (q == null || q.isBlank()) return null;
            String like = "%" + q.toLowerCase() + "%";
            return cb.or(
                    cb.like(cb.lower(root.get("obligationCode")), like),
                    cb.like(cb.lower(root.get("materialName")), like),
                    cb.like(cb.lower(root.get("testName")), like),
                    cb.like(cb.lower(root.get("batchLotNo")), like)
            );
        };
    }
}