package com.er.erbackend.rfi.service;

import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.er.erbackend.service.NotificationService;


@Service
public class RfiSchedulerService {

    private static final Logger log = LoggerFactory.getLogger(RfiSchedulerService.class);

    private static final String CANCEL_REASON =
            "Inspection not commenced by Contractor within the stipulated "
                    + "inspection window (24hrs from scheduled date & time)";

    /** Job 1 redirect (as requested). */
    private static final String CANCEL_REDIRECT_URL = "/rfi/log/";

    /** Reminder redirect - change to "/rfi/log" if you prefer the list page. */
    private static final String REMINDER_REDIRECT_PREFIX = "/rfi/log/";

    /** Job 4 redirect - change this to your validation page route if different. */
    private static final String VALIDATION_REDIRECT_PREFIX = "/rfi/validation/";

    /** Job 5 redirect - inspection not closed reminder. */
    private static final String INSPECTION_NOT_CLOSED_REDIRECT_PREFIX = "/rfi/inspection/";

    private final NamedParameterJdbcTemplate jdbc;
    private final NotificationService notificationService;

    public RfiSchedulerService(NamedParameterJdbcTemplate jdbc,
                               NotificationService notificationService) {
        this.jdbc = jdbc;
        this.notificationService = notificationService;
    }

    // ------------------------------------------------------------------
    // JOB 1 : auto-cancel RFIs the contractor never submitted (24h after
    //         scheduled inspection date + time)   -- UNCHANGED
    // ------------------------------------------------------------------

    private static final String CANCEL_SQL =
            "UPDATE rfi_data "
          + "SET status = 'CANCELLED', "
          + "    reason_for_delete = :reason, "
          + "    is_deleted = TRUE "
          + "WHERE LOWER(TRIM(COALESCE(rfi_required, ''))) != 'no' "
          + "  AND contractor_submitted_on IS NULL "
          + "  AND date_of_inspection IS NOT NULL "
          + "  AND time_of_inspection IS NOT NULL "
          + "  AND (date_of_inspection + time_of_inspection) < (NOW() - INTERVAL '24 hours') "
          + "  AND status NOT IN ('DELETED', 'CANCELLED', 'INSPECTION_DONE') "
          + "RETURNING id, rfi_id, created_by_user_id, "
          + "          user_id_of_representative, assigned_person_userid";

    @Transactional
    public void cancelExpiredContractorPendingRfis() {

        // UPDATE ... RETURNING => only the rows actually cancelled are notified
        List<RfiRow> cancelled = jdbc.query(
                CANCEL_SQL,
                new MapSqlParameterSource("reason", CANCEL_REASON),
                (rs, i) -> {
                    RfiRow row = new RfiRow();
                    row.id = rs.getLong("id");
                    row.rfiId = rs.getString("rfi_id");
                    addCsv(row.recipients, rs.getString("created_by_user_id"));
                    addCsv(row.recipients, rs.getString("user_id_of_representative"));
                    addCsv(row.recipients, rs.getString("assigned_person_userid"));
                    return row;
                });

        if (cancelled.isEmpty()) {
            return;
        }

        log.info("RFI auto-cancel: {} RFI(s) cancelled", cancelled.size());

        for (RfiRow row : cancelled) {

            send(
                row,
                "RFI Automatically Cancelled",
                "RFI " + label(row)
                        + " has been automatically cancelled because the Contractor "
                        + "did not initiate the inspection within 24 hours of the "
                        + "scheduled inspection time.",
                "RFI_AUTO_CANCELLED",
                CANCEL_REDIRECT_URL + row.id
            );

        }
    }

    // ------------------------------------------------------------------
    // JOB 2 / JOB 3 : reminders - engineer has not inspected
    //                 (at most ONE reminder per RFI per ~24 hours)
    // ------------------------------------------------------------------

    private static final String REMINDER_SQL =
            "SELECT r.id, r.rfi_id, r.created_by_user_id, r.assigned_person_userid, v.validators, "
          + "       NOW() - r.contractor_submitted_on AS age, "
          + "       EXTRACT(EPOCH FROM (NOW() - r.contractor_submitted_on))::BIGINT AS age_seconds "
          + "FROM rfi_data r "
          + "LEFT JOIN contract c ON r.contract_id = c.contract_id "
          + "LEFT JOIN LATERAL ( "
          + "    SELECT STRING_AGG(DISTINCT u.user_id::TEXT, ', ' ORDER BY u.user_id::TEXT) AS validators "
          + "    FROM user_permissions up "
          + "    JOIN \"user\" u ON u.user_id = up.user_id "
          + "    JOIN contract_executive ce ON ce.executive_user_id_fk = up.user_id "
          + "    WHERE ce.contract_id_fk = c.contract_id "
          + "      AND up.can_validate = TRUE "
          + "      AND LOWER(TRIM(up.permission_type)) = "
          + "          CASE UPPER(r.rfi_category::TEXT) "
          + "              WHEN 'WORK' THEN 'work' "
          + "              WHEN 'QUALITY_OR_SAFETY' THEN 'quality_or_safety' "
          + "              WHEN 'MATERIAL' THEN 'material' "
          + "          END "
          + "      AND up.validate_type IS NOT NULL "
          + "      AND TRIM(up.validate_type) <> '' "
          + "      AND UPPER(TRIM(up.validate_type)) IN (:validateTypes) "
          + "      AND NOT EXISTS ( "
          + "          SELECT 1 FROM rfi_validation rv "
          + "          WHERE rv.rfi_id_fk = r.id "
          + "            AND rv.is_validation_completed = TRUE "
          + "            AND UPPER(TRIM(rv.validation_type)) = UPPER(TRIM(up.validate_type)) "
          + "      ) "
          + ") v ON TRUE "
          + "WHERE r.contractor_submitted_on IS NOT NULL "
          + "  AND r.engineer_submitted_on IS NULL "
          + "  AND r.contractor_submitted_on < NOW() - (:hours * INTERVAL '1 hour') "
          + "  %UPPER_BOUND% "
          + "  AND r.status NOT IN ('DELETED', 'CANCELLED', 'UNDER_CON_RECTIFICATION', "
          + "                       'CON_INSP_ONGOING', 'INSPECTION_DONE') "
          + "  AND r.is_under_engg_rectification = FALSE "
          + "  AND NOT EXISTS ( "
          + "      SELECT 1 FROM rfi_inspection_details i "
          + "      WHERE i.rfi_id_fk = r.id "
          + "        AND LOWER(i.uploaded_by) = 'engg' "
          + "        AND i.work_status = 1 "
          + "  ) "
          // ---- once-a-day guard ----
          + "  AND ( r.last_engineer_reminder_at IS NULL "
          + "     OR r.last_engineer_reminder_at < r.contractor_submitted_on "
          + "     OR r.last_engineer_reminder_at < NOW() - INTERVAL '23 hours 55 minutes' ) "
          + "ORDER BY r.contractor_submitted_on DESC";

    /** Job 2 - 24 to 72 hours only, validators SSE + AXEN. */
    public void send24HourEngineerReminders() {
        sendEngineerReminders(24, 72, List.of("SSE", "AXEN"), "RFI_REMINDER_24H");
    }

    /** Job 3 - 72 hours and above, validators DY_CE + SSE + AXEN. */
    public void send72HourEngineerReminders() {
        sendEngineerReminders(72, null, List.of("DY_CE", "SSE", "AXEN"), "RFI_REMINDER_72H");
    }

    /**
     * Sends at most one reminder per RFI per ~24 hours.
     *
     * @param hours    RFI must be older than this many hours
     * @param maxHours RFI must be younger than this many hours (null = no upper limit)
     */
    private void sendEngineerReminders(int hours, Integer maxHours,
                                       List<String> validateTypes, String type) {

        MapSqlParameterSource params = new MapSqlParameterSource()
                .addValue("hours", hours)
                .addValue("validateTypes", validateTypes);

        String upperBound = "";
        if (maxHours != null) {
            upperBound = "AND r.contractor_submitted_on >= NOW() - (:maxHours * INTERVAL '1 hour')";
            params.addValue("maxHours", maxHours);
        }

        String sql = REMINDER_SQL.replace("%UPPER_BOUND%", upperBound);

        List<RfiRow> rows = jdbc.query(sql, params, (rs, i) -> {
            RfiRow row = new RfiRow();
            row.id = rs.getLong("id");
            row.rfiId = rs.getString("rfi_id");
            addCsv(row.recipients, rs.getString("created_by_user_id"));
            addCsv(row.recipients, rs.getString("assigned_person_userid"));
            addCsv(row.recipients, rs.getString("validators"));
            row.ageSeconds = rs.getLong("age_seconds");
            return row;
        });

        if (rows.isEmpty()) {
            return;
        }

        log.info("RFI {}h reminder: {} RFI(s) found", hours, rows.size());

        for (RfiRow row : rows) {

            boolean sent = send(
                row,
                "Pending Engineer Inspection – RFI Reminder",
                "RFI " + label(row)
                        + " is awaiting Engineer inspection. "
                        + "The inspection has been pending for "
                        + formatAge(row.ageSeconds)
                        + " since submission by the Contractor.",
                type,
                REMINDER_REDIRECT_PREFIX + row.id
            );

            // mark only after a successful send, so a failed send retries at the next hourly run
            if (sent) {
                jdbc.update(
                    "UPDATE rfi_data SET last_engineer_reminder_at = NOW() WHERE id = :id",
                    new MapSqlParameterSource("id", row.id));
            }
        }
    }

    // ------------------------------------------------------------------
    // JOB 4 : validation pending - validator (sent_to_user_id) has not
    //         acted (action IS NULL) for more than 24 hours.
    //         One reminder per validation row per ~24 hours.
    // ------------------------------------------------------------------

    private static final String VALIDATION_PENDING_SQL =
            "SELECT v.id AS validation_id, r.id, r.rfi_id, "
          + "       v.sent_to_user_id, v.sent_to_user_name, v.validation_type, "
          + "       EXTRACT(EPOCH FROM (NOW() - v.sent_for_validation_at))::BIGINT AS age_seconds "
          + "FROM rfi_validation v "
          + "JOIN rfi_data r ON r.id = v.rfi_id_fk "
          + "WHERE v.action IS NULL "
          + "  AND v.sent_for_validation_at IS NOT NULL "
          + "  AND v.sent_for_validation_at < NOW() - INTERVAL '24 hours' "
          + "  AND v.sent_to_user_id IS NOT NULL "
          + "  AND TRIM(v.sent_to_user_id) <> '' "
          + "  AND r.status NOT IN ('DELETED', 'CANCELLED') "
          // ---- once-a-day guard ----
          + "  AND ( v.last_reminder_at IS NULL "
          + "     OR v.last_reminder_at < v.sent_for_validation_at "
          + "     OR v.last_reminder_at < NOW() - INTERVAL '23 hours 55 minutes' ) "
          + "ORDER BY v.sent_for_validation_at ASC";

    /** Job 4 - reminds each validator whose validation has been pending for 24h+. */
    public void sendPendingValidationReminders() {

        List<RfiRow> rows = jdbc.query(
                VALIDATION_PENDING_SQL,
                new MapSqlParameterSource(),
                (rs, i) -> {
                    RfiRow row = new RfiRow();
                    row.validationId = rs.getLong("validation_id");
                    row.id = rs.getLong("id");
                    row.rfiId = rs.getString("rfi_id");
                    row.validationType = rs.getString("validation_type");
                    row.ageSeconds = rs.getLong("age_seconds");
                    addCsv(row.recipients, rs.getString("sent_to_user_id"));
                    return row;
                });

        if (rows.isEmpty()) {
            return;
        }

        log.info("RFI validation reminder: {} pending validation(s) found", rows.size());

        for (RfiRow row : rows) {

            String typeText = (row.validationType != null && !row.validationType.isBlank())
                    ? " (" + row.validationType.trim() + ")"
                    : "";

            boolean sent = send(
                row,
                "Pending RFI Validation – Reminder",
                "RFI " + label(row)
                        + " is awaiting your validation" + typeText + ". "
                        + "It has been pending for "
                        + formatAge(row.ageSeconds)
                        + " since it was sent for validation.",
                "RFI_VALIDATION_REMINDER",
                VALIDATION_REDIRECT_PREFIX + row.id
            );

            if (sent) {
                jdbc.update(
                    "UPDATE rfi_validation SET last_reminder_at = NOW() WHERE id = :id",
                    new MapSqlParameterSource("id", row.validationId));
            }
        }
    }

    // ------------------------------------------------------------------
    // JOB 5 : inspection not closed - RFI is INSPECTED_BY_AE and the
    //         engineer submitted the inspection more than 24 hours ago,
    //         but the RFI is still not closed.
    //         Notifies assigned_person_userid (Engineers), once per ~24 hours.
    // ------------------------------------------------------------------

    private static final String INSPECTION_NOT_CLOSED_SQL =
            "SELECT r.id, r.rfi_id, r.assigned_person_userid, "
          + "       EXTRACT(EPOCH FROM (NOW() - r.engineer_submitted_on))::BIGINT AS age_seconds "
          + "FROM rfi_data r "
          + "WHERE r.status = 'INSPECTED_BY_AE' "
          + "  AND r.engineer_submitted_on IS NOT NULL "
          + "  AND r.engineer_submitted_on < NOW() - INTERVAL '24 hours' "
          + "  AND r.assigned_person_userid IS NOT NULL "
          + "  AND TRIM(r.assigned_person_userid) <> '' "
          // ---- once-a-day guard ----
          + "  AND ( r.last_insp_not_closed_reminder_at IS NULL "
          + "     OR r.last_insp_not_closed_reminder_at < r.engineer_submitted_on "
          + "     OR r.last_insp_not_closed_reminder_at < NOW() - INTERVAL '23 hours 55 minutes' ) "
          + "ORDER BY r.engineer_submitted_on ASC";

    /** Job 5 - reminds assigned Engineers that an inspected RFI has not been closed. */
    public void sendInspectionNotClosedReminders() {

        List<RfiRow> rows = jdbc.query(
                INSPECTION_NOT_CLOSED_SQL,
                new MapSqlParameterSource(),
                (rs, i) -> {
                    RfiRow row = new RfiRow();
                    row.id = rs.getLong("id");
                    row.rfiId = rs.getString("rfi_id");
                    row.ageSeconds = rs.getLong("age_seconds");
                    addCsv(row.recipients, rs.getString("assigned_person_userid"));
                    return row;
                });

        if (rows.isEmpty()) {
            return;
        }

        log.info("RFI inspection-not-closed reminder: {} RFI(s) found", rows.size());

        for (RfiRow row : rows) {

            boolean sent = send(
                row,
                "Inspection Not Closed – RFI Reminder",
                "RFI " + label(row)
                        + " inspection is not closed. "
                        + "It has been pending closure for "
                        + formatAge(row.ageSeconds)
                        + " since the inspection was submitted by the Engineer.",
                "RFI_INSPECTION_NOT_CLOSED",
                INSPECTION_NOT_CLOSED_REDIRECT_PREFIX + row.id
            );

            // mark only after a successful send, so a failed send retries at the next hourly run
            if (sent) {
                jdbc.update(
                    "UPDATE rfi_data SET last_insp_not_closed_reminder_at = NOW() WHERE id = :id",
                    new MapSqlParameterSource("id", row.id));
            }
        }
    }

    // ------------------------------------------------------------------
    // helpers
    // ------------------------------------------------------------------

    /** @return true if the notification was handed to NotificationService without error. */
    private boolean send(RfiRow row, String title, String body, String type, String redirectUrl) {

        if (row.recipients.isEmpty()) {
            return false;
        }

        try {
            Map<String, String> data = new HashMap<>();
            data.put("type", type);
            data.put("referenceId", String.valueOf(row.id));
            data.put("referenceType", "RFI");
            data.put("redirectUrl", redirectUrl);

            notificationService.notifyUsers(
                    row.recipients,
                    title,
                    body,
                    type,
                    String.valueOf(row.id),
                    "RFI",
                    redirectUrl,
                    data);

            return true;

        } catch (Exception e) {
            // one failed notification must not stop the others (or roll back the cancel)
            log.error("Failed to send '{}' notification for RFI id {}", type, row.id, e);
            return false;
        }
    }

    private static String label(RfiRow row) {
        return row.rfiId != null && !row.rfiId.isBlank() ? row.rfiId : "#" + row.id;
    }

    /**
     * Formats seconds in simple words, e.g. "10 days 1 hr 40 min", "1 day 3 hrs", "5 hrs 20 min".
     * Days are shown only when the age is a day or more.
     */
    private static String formatAge(long totalSeconds) {
        long totalMinutes = Math.max(totalSeconds, 0) / 60;
        long days = totalMinutes / (24 * 60);
        long hours = (totalMinutes % (24 * 60)) / 60;
        long minutes = totalMinutes % 60;

        StringBuilder sb = new StringBuilder();
        if (days > 0) {
            sb.append(days).append(days == 1 ? " day" : " days");
        }
        if (hours > 0) {
            if (sb.length() > 0) sb.append(' ');
            sb.append(hours).append(hours == 1 ? " hr" : " hrs");
        }
        if (minutes > 0) {
            if (sb.length() > 0) sb.append(' ');
            sb.append(minutes).append(" min");
        }
        return sb.length() > 0 ? sb.toString() : "less than a minute";
    }

    /** Splits a comma separated user id string and adds the trimmed, non-empty ids. */
    private static void addCsv(Set<String> target, String csv) {
        if (csv == null || csv.isBlank()) {
            return;
        }
        for (String part : csv.split(",")) {
            String userId = part.trim();
            if (!userId.isEmpty()) {
                target.add(userId);
            }
        }
    }

    private static class RfiRow {
        Long id;
        Long validationId;
        String rfiId;
        String validationType;
        long ageSeconds;
        final Set<String> recipients = new LinkedHashSet<>();
    }
}