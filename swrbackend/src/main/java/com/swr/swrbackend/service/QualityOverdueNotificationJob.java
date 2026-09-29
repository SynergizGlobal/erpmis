package com.swr.swrbackend.service;

import com.swr.swrbackend.entity.NcrObservation;
import com.swr.swrbackend.entity.TestObligation;
import com.swr.swrbackend.enums.ContractorStatus;
import com.swr.swrbackend.enums.EngineerStatus;
import com.swr.swrbackend.enums.NcrStatus;
import com.swr.swrbackend.repo.NcrObservationRepository;
import com.swr.swrbackend.repo.TestObligationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Component
@RequiredArgsConstructor
public class QualityOverdueNotificationJob {

    private static final int OVERDUE_DAYS = 3;

    private final TestObligationRepository testObligationrepo;
    private final NcrObservationRepository ncrObservationrepo;
    private final QualityNotificationService notificationService;
    private final IUserService userService;
    private final JdbcTemplate jdbcTemplate;

    private String resolveEmail(String userCode) {
        if (userCode == null || userCode.isBlank()) return null;
        return userService.findById(userCode)
                .map(com.swr.swrbackend.entity.User::getEmailId)
                .orElse(null);
    }

    private String resolveEngineerEmailForContract(String contractId) {
        if (contractId == null || contractId.isBlank()) return null;
        try {
            String dyHodUserId = jdbcTemplate.queryForObject(
                    "SELECT dy_hod_user_id_fk FROM contract WHERE contract_id = ?",
                    String.class, contractId);
            return resolveEmail(dyHodUserId);
        } catch (EmptyResultDataAccessException e) {
            return null;
        }
    }

    private String resolveHodEmailForContract(String contractId) {
        if (contractId == null || contractId.isBlank()) return null;
        try {
            String hodUserId = jdbcTemplate.queryForObject(
                    "SELECT hod_user_id_fk FROM contract WHERE contract_id = ?",
                    String.class, contractId);
            return resolveEmail(hodUserId);
        } catch (EmptyResultDataAccessException e) {
            return null;
        }
    }

    /** AXEN/XEN executives assigned to this contract via contract_executive. */
    private List<String> resolveAxenXenEmailsForContract(String contractId) {
        if (contractId == null || contractId.isBlank()) return List.of();
        return jdbcTemplate.query(
                "SELECT u.email_id FROM contract_executive ce "
                        + "JOIN \"user\" u ON u.user_id = ce.executive_user_id_fk "
                        + "WHERE ce.contract_id_fk = ? "
                        + "AND (u.designation LIKE 'XEN/%' OR u.designation LIKE 'AXEN/%')",
                (rs, rowNum) -> rs.getString("email_id"), contractId);
    }

    private static void addIfPresent(List<String> list, String email) {
        if (email != null && !email.isBlank()) list.add(email);
    }

    @Scheduled(cron = "0 0 8 * * *")
    public void runDailyOverdueSweep() {
        checkReviewOverdue();
        checkNcrTargetDates();
    }

    void checkReviewOverdue() {
        LocalDateTime cutoff = LocalDateTime.now().minusDays(OVERDUE_DAYS);
        List<TestObligation> overdue = testObligationrepo.findByContractorStatusAndEngineerStatusAndSubmittedOnBefore(
                ContractorStatus.SUBMITTED, EngineerStatus.PENDING, cutoff);

        for (TestObligation o : overdue) {
            List<String> recipients = new ArrayList<>();
            addIfPresent(recipients, resolveEmail(o.getSubmittedBy()));
            addIfPresent(recipients, resolveEngineerEmailForContract(o.getContractId()));
            addIfPresent(recipients, resolveHodEmailForContract(o.getContractId()));
            recipients.addAll(resolveAxenXenEmailsForContract(o.getContractId()));

            NotificationContext context = NotificationContext.builder()
                    .testName(o.getTestName())
                    .materialName(o.getMaterialName())
                    .projectId(o.getProjectId())
                    .contractId(o.getContractId())
                    .batchLotNo(o.getBatchLotNo())
                    .build();
            notificationService.notifyReviewOverdue(recipients, o.getObligationCode(), context);
        }
    }

    void checkNcrTargetDates() {
        LocalDate today = LocalDate.now();
        LocalDate approachingWindow = today.plusDays(OVERDUE_DAYS);
        List<NcrObservation> openWithTarget = ncrObservationrepo.findByStatusInAndTargetClosureDateIsNotNull(
                List.of(NcrStatus.OPEN, NcrStatus.RETURNED));

        for (NcrObservation ncr : openWithTarget) {
            LocalDate target = ncr.getTargetClosureDate();
            NotificationContext context = NotificationContext.builder()
                    .projectId(ncr.getProjectId())
                    .contractId(ncr.getContractId())
                    .build();

            if (target.isBefore(today)) {
                List<String> recipients = new ArrayList<>();
                addIfPresent(recipients, resolveEmail(ncr.getResponsibleContractorId()));
                addIfPresent(recipients, resolveEngineerEmailForContract(ncr.getContractId()));
                addIfPresent(recipients, resolveHodEmailForContract(ncr.getContractId()));
                recipients.addAll(resolveAxenXenEmailsForContract(ncr.getContractId()));
                notificationService.notifyNcrTargetDateExceeded(recipients, ncr.getNcrCode(), context);
            } else if (!target.isAfter(approachingWindow)) {
                List<String> recipients = new ArrayList<>();
                addIfPresent(recipients, resolveEmail(ncr.getResponsibleContractorId()));
                addIfPresent(recipients, resolveEngineerEmailForContract(ncr.getContractId()));
                notificationService.notifyNcrTargetDateApproaching(recipients, ncr.getNcrCode(), context);
            }
        }
    }
}
