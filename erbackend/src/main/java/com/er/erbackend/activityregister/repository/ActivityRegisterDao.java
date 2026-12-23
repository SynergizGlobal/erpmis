package com.er.erbackend.activityregister.repository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.er.erbackend.activityregister.dto.*;

@Repository
public class ActivityRegisterDao {
	private final NamedParameterJdbcTemplate jdbc;

	public ActivityRegisterDao(JdbcTemplate jdbcTemplate) {
		this.jdbc = new NamedParameterJdbcTemplate(jdbcTemplate);
	}

	// One SELECT for the table and for a single activity.
	// Actual Start / Finish come from p6_activity_progress (first / last progress
	// date),
	// Actual Finish only when completed >= scope (same rule as New Activities
	// Update).
	private static final String SELECT_ACTIVITY = """
			select a.p6_activity_id, a.task_code, a.component, a.component_id,
			       a.p6_activity_name, a.unit, a.scope, coalesce(a.completed, 0) as completed, a.weightage,
			       a.baseline_start, a.baseline_finish,
			       a.start  as expected_start,
			       a.finish as expected_finish,
			       pg.actual_start,
			       case when coalesce(a.completed, 0) > 0 and a.completed >= coalesce(a.scope, 0)
			            then pg.actual_finish end                               as actual_finish,
			       greatest(a.created_date, a.modified_date, pg.last_progress_at) as last_updated_on,
			       coalesce(pg.progress_count, 0)                              as progress_count,
			       s.structure_type_fk                                         as structure_type,
			       s.structure
			from p6_activities a
			left join structure s on s.structure_id = a.structure_id_fk
			left join (
			     select p.p6_activity_id_fk,
			            min(p.progress_date) as actual_start,
			            max(p.progress_date) as actual_finish,
			            max(p.created_date)  as last_progress_at,
			            count(*)             as progress_count
			     from p6_activity_progress p
			     group by p.p6_activity_id_fk
			) pg on pg.p6_activity_id_fk = a.p6_activity_id
			where (a.component_details <> 'OBC' or a.component_details is null)
			  and a.is_deleted = false
			""";

	private static final RowMapper<ActivityRowDto> ROW = (rs, i) -> new ActivityRowDto(rs.getInt("p6_activity_id"),
			rs.getString("task_code"), rs.getString("component"), rs.getString("component_id"),
			rs.getString("p6_activity_name"), rs.getString("unit"), rs.getBigDecimal("scope"),
			rs.getBigDecimal("completed"), rs.getBigDecimal("weightage"),
			rs.getObject("baseline_start", LocalDate.class), rs.getObject("baseline_finish", LocalDate.class),
			rs.getObject("expected_start", LocalDate.class), rs.getObject("expected_finish", LocalDate.class),
			rs.getObject("actual_start", LocalDate.class), rs.getObject("actual_finish", LocalDate.class),
			rs.getObject("last_updated_on", LocalDateTime.class), "Active", rs.getInt("progress_count"),
			rs.getString("structure_type"), rs.getString("structure"));

	public List<ActivityRowDto> list(String contractId, String structureType, String structure) {
		StringBuilder sql = new StringBuilder(SELECT_ACTIVITY).append(" and a.contract_id_fk = :contractId");
		MapSqlParameterSource p = new MapSqlParameterSource("contractId", contractId);
		if (structureType != null && !structureType.isBlank()) {
			sql.append(" and s.structure_type_fk = :structureType");
			p.addValue("structureType", structureType);
		}
		if (structure != null && !structure.isBlank()) {
			sql.append(" and s.structure = :structure");
			p.addValue("structure", structure);
		}
		sql.append(" order by s.structure, a.task_code, a.p6_activity_id");
		return jdbc.query(sql.toString(), p, ROW);
	}
    // ================= Page 2: View =================

    public Optional<ActivityRowDto> findById(Integer id) {
        return jdbc.query(SELECT_ACTIVITY + " and a.p6_activity_id = :id",
                new MapSqlParameterSource("id", id), ROW).stream().findFirst();
    }

    // An RFI is linked to an activity through its measurement rows (measurements.activity_id_fk).
    // Quantity = this activity's measurement rows only. Inspection details come from
    // rfi_inspection_details: one row by the contractor (CON) and one by the engineer (Engg).
    public List<LinkedRfiDto> linkedRfis(Integer activityId) {
        String sql = """
            select r.id, r.rfi_id,
                   coalesce(i.engg_date, i.any_date, r.date_of_inspection) as inspection_date,
                   coalesce(r.closed_date, r.engineer_submitted_date)      as closed_date,
                   i.con_by, i.engg_by, q.quantity, r.description, r.status
            from (select m.rfi_id_fk, sum(m.total_qty) as quantity
                  from measurements m
                  where m.activity_id_fk = :id
                  group by m.rfi_id_fk) q
            join rfi_data r on r.id = q.rfi_id_fk
            left join lateral (
                 select max(d.inspection_date) filter (where d.uploaded_by = 'Engg') as engg_date,
                        max(d.inspection_date)                                      as any_date,
                        max(d.submitted_by)    filter (where d.uploaded_by = 'CON')  as con_by,
                        max(d.submitted_by)    filter (where d.uploaded_by = 'Engg') as engg_by
                 from rfi_inspection_details d
                 where d.rfi_id_fk = r.id
            ) i on true
            where coalesce(r.is_deleted, false) = false
              and r.status <> 'DELETED'
            order by inspection_date nulls last, r.id
            """;
        return jdbc.query(sql, new MapSqlParameterSource("id", activityId), (rs, i) -> new LinkedRfiDto(
                rs.getLong("id"), rs.getString("rfi_id"),
                rs.getObject("inspection_date", LocalDate.class), rs.getObject("closed_date", LocalDate.class),
                rs.getString("con_by"), rs.getString("engg_by"),
                rs.getBigDecimal("quantity"), rs.getString("description"), rs.getString("status")));
    }

    // ================= Page 3: See Revisions =================

    private static final ObjectMapper JSON = new ObjectMapper();

    // R1 "Initial Creation" for an activity that does not have it yet (same SQL as the backfill script)
    private static final String INSERT_R1 = """
        insert into p6_activity_revision (p6_activity_id_fk, revision_no, action, changes, reason, changed_by, changed_at)
        select a.p6_activity_id, 1, 'CREATE',
               jsonb_build_array(jsonb_build_object(
                   'field', 'Initial Creation', 'oldValue', '-',
                   'newValue', concat('Unit: ', coalesce(a.unit, '-'), ', Scope: ', coalesce(a.scope::text, '-'),
                                      ', BL: ', coalesce(to_char(a.baseline_start, 'YYYY-MM-DD'), '-'),
                                      ' to ', coalesce(to_char(a.baseline_finish, 'YYYY-MM-DD'), '-')))),
               'Activity added from approved baseline (P6 upload)',
               coalesce(a.created_by_user_id_fk, 'SYSTEM'), coalesce(a.created_date, now())
        from p6_activities a
        where a.p6_activity_id = :id
          and not exists (select 1 from p6_activity_revision r where r.p6_activity_id_fk = a.p6_activity_id)
        """;

    public List<RevisionDto> revisions(Integer activityId) {
        String sql = """
            select r.revision_no, r.changed_at,
                   coalesce(r.changed_by_name, u.user_name, r.changed_by) as changed_by,
                   r.action, r.changes::text as changes, r.reason
            from p6_activity_revision r
            left join "user" u on u.user_id = r.changed_by
            where r.p6_activity_id_fk = :id
            order by r.revision_no desc
            """;
        return jdbc.query(sql, new MapSqlParameterSource("id", activityId), (rs, i) -> new RevisionDto(
                rs.getInt("revision_no"), rs.getObject("changed_at", LocalDateTime.class),
                rs.getString("changed_by"), rs.getString("action"),
                readChanges(rs.getString("changes")), rs.getString("reason")));
    }

    private static List<ChangeDto> readChanges(String json) {
        try {
            return json == null ? List.of() : JSON.readValue(json, new TypeReference<List<ChangeDto>>() {});
        } catch (Exception e) {
            return List.of();
        }
    }

    // ================= Page 4: Edit =================

    // Locks the activity row until the transaction ends, so two users cannot change it at the same time
    public boolean lockActivity(Integer id) {
        return !jdbc.queryForList("select p6_activity_id from p6_activities where p6_activity_id = :id for update",
                new MapSqlParameterSource("id", id), Integer.class).isEmpty();
    }

    // Tells the trigger trg_p6_activity_revision that this change comes from Activity Register,
    // which writes its own revision with the user's reason. Valid only until the transaction ends.
    public void markActivityRegisterChange() {
        jdbc.queryForObject("select set_config('swr.revision_source', 'activity_register', true)",
                new MapSqlParameterSource(), String.class);
    }

    // Units already used by activities (the "unit" master table uses different names)
    public List<String> units() {
        return jdbc.queryForList("""
            select distinct unit from p6_activities
            where unit is not null and unit <> ''
            order by unit
            """, new MapSqlParameterSource(), String.class);
    }

    public int updateActivity(Integer id, String unit, BigDecimal scope,
                              LocalDate expectedStart, LocalDate expectedFinish, String userId) {
        return jdbc.update("""
            update p6_activities
               set unit = :unit, scope = :scope, start = :expectedStart, finish = :expectedFinish,
                   modified_by_user_id_fk = :userId, modified_date = now()
             where p6_activity_id = :id
            """, new MapSqlParameterSource().addValue("id", id).addValue("unit", unit)
                    .addValue("scope", scope).addValue("expectedStart", expectedStart)
                    .addValue("expectedFinish", expectedFinish).addValue("userId", userId));
    }

    // Adds the next revision (R2, R3 ...). R1 is created first if the activity has none.
    public void addRevision(Integer activityId, String action, List<ChangeDto> changes,
                            String reason, String userId, String userName) {
        jdbc.update(INSERT_R1, new MapSqlParameterSource("id", activityId));
        String json;
        try {
            json = JSON.writeValueAsString(changes);
        } catch (Exception e) {
            throw new IllegalStateException("Could not save revision", e);
        }
        jdbc.update("""
            insert into p6_activity_revision
                   (p6_activity_id_fk, revision_no, action, changes, reason, changed_by, changed_by_name, changed_at)
            values (:id,
                    (select coalesce(max(revision_no), 0) + 1 from p6_activity_revision where p6_activity_id_fk = :id),
                    :action, cast(:changes as jsonb), :reason, :userId, :userName, now())
            """, new MapSqlParameterSource("id", activityId).addValue("action", action)
                    .addValue("changes", json).addValue("reason", reason)
                    .addValue("userId", userId).addValue("userName", userName));
    }

    // ================= Page 5: Delete =================

    // RFIs (not deleted, not rejected by Clear Actuals) that picked this activity in their measurements
    public int rfiCount(Integer activityId) {
        Integer n = jdbc.queryForObject("""
            select count(distinct m.rfi_id_fk)
            from measurements m
            join rfi_data r on r.id = m.rfi_id_fk
            where m.activity_id_fk = :id
              and coalesce(r.is_deleted, false) = false
              and r.status not in ('DELETED', 'REJECTED')
            """, new MapSqlParameterSource("id", activityId), Integer.class);
        return n == null ? 0 : n;
    }

    // Soft delete: the row stays in the table with the reason, user and time
    public int softDelete(Integer id, String reason, String userId) {
        return jdbc.update("""
            update p6_activities
               set is_deleted = true, delete_reason = :reason, deleted_by = :userId, deleted_at = now()
             where p6_activity_id = :id and is_deleted = false
            """, new MapSqlParameterSource().addValue("id", id).addValue("reason", reason)
                    .addValue("userId", userId));
    }

    // ================= Access (who sees which contracts) =================

    // "Their contract": HOD / Dy HOD of the contract, or one of its contract executives.
    // Contractor companies (byCompany) also see the contracts awarded to their organisation.
    private static final String USER_CONTRACT = """
        (c.hod_user_id_fk = :userId or c.dy_hod_user_id_fk = :userId
         or exists (select 1 from contract_executive ce
                    where ce.contract_id_fk = c.contract_id and ce.executive_user_id_fk = :userId)
         or (:byCompany and c.contractor_id_fk = (select u.organization from "user" u where u.user_id = :userId)))
        """;

    // The user's organisation type (contractor.contractor_specilization_fk), e.g. "Construction Site Office"
    public String organisationType(String userId) {
        return jdbc.queryForList("""
            select k.contractor_specilization_fk
            from "user" u join contractor k on k.contractor_id = u.organization
            where u.user_id = :userId
            """, new MapSqlParameterSource("userId", userId), String.class).stream().findFirst().orElse(null);
    }

    // Contracts for the Project / Contract dropdowns: only contracts that have activities
    public List<ContractOptionDto> contracts(boolean allContracts, String userId, boolean byCompany) {
        String sql = """
            select c.contract_id, c.contract_short_name, p.project_id, p.project_name
            from contract c
            join project p on p.project_id = c.project_id_fk
            where exists (select 1 from p6_activities a where a.contract_id_fk = c.contract_id and a.is_deleted = false)
              and (:allContracts or """ + USER_CONTRACT + """
            )
            order by p.project_name, c.contract_id
            """;
        return jdbc.query(sql, new MapSqlParameterSource("allContracts", allContracts)
                .addValue("userId", userId).addValue("byCompany", byCompany),
                (rs, i) -> new ContractOptionDto(rs.getString("contract_id"), rs.getString("contract_short_name"),
                        rs.getString("project_id"), rs.getString("project_name")));
    }

    public boolean isUserContract(String userId, String contractId, boolean byCompany) {
        Integer n = jdbc.queryForObject("select count(*) from contract c where c.contract_id = :contractId and "
                + USER_CONTRACT, new MapSqlParameterSource("contractId", contractId)
                .addValue("userId", userId).addValue("byCompany", byCompany), Integer.class);
        return n != null && n > 0;
    }

    // Contract of a (not deleted) activity
    public Optional<String> contractOfActivity(Integer id) {
        return jdbc.queryForList("""
            select contract_id_fk from p6_activities where p6_activity_id = :id and is_deleted = false
            """, new MapSqlParameterSource("id", id), String.class).stream().findFirst();
    }

    // ================= Page 6: Clear Actuals =================

    // The RFI a progress row came from: the RFI module writes remarks 'from RFI - <rfi_data.id>'.
    // NULL = progress entry that was not created by an RFI.
    private static String rfiRef(String alias) {
        return "(case when " + alias + ".remarks ~ '^from RFI - [0-9]+$' then substring(" + alias
                + ".remarks from '[0-9]+$') end)";
    }

    // This activity's progress, one row per RFI (the actual quantity that can be cleared)
    public List<ClearableRfiDto> clearableRfis(Integer activityId) {
        String sql = """
            select q.rfi_ref, q.quantity, r.id, r.rfi_id, r.status, r.description,
                   coalesce(i.engg_date, i.any_date, r.date_of_inspection) as inspection_date,
                   coalesce(r.closed_date, r.engineer_submitted_date)      as closed_date,
                   i.con_by, i.engg_by,
                   (select count(distinct o.p6_activity_id_fk) from p6_activity_progress o
                     where q.rfi_ref is not null and o.remarks = 'from RFI - ' || q.rfi_ref
                       and o.p6_activity_id_fk <> :id)                     as other_activities
            from (select """ + rfiRef("p") + """
                          as rfi_ref, cast(sum(p.completed_scope) as numeric) as quantity
                  from p6_activity_progress p
                  where p.p6_activity_id_fk = :id
                  group by 1) q
            left join rfi_data r on r.id = cast(q.rfi_ref as bigint)
            left join lateral (
                 select max(d.inspection_date) filter (where d.uploaded_by = 'Engg') as engg_date,
                        max(d.inspection_date)                                      as any_date,
                        max(d.submitted_by)    filter (where d.uploaded_by = 'CON')  as con_by,
                        max(d.submitted_by)    filter (where d.uploaded_by = 'Engg') as engg_by
                 from rfi_inspection_details d
                 where d.rfi_id_fk = r.id
            ) i on true
            order by inspection_date nulls last, q.rfi_ref nulls last
            """;
        return jdbc.query(sql, new MapSqlParameterSource("id", activityId), (rs, i) -> {
            String ref = rs.getString("rfi_ref");
            Long rfiId = rs.getObject("id") == null ? null : rs.getLong("id");
            String source = ref == null ? "MANUAL" : rfiId == null ? "RFI_NOT_FOUND" : "RFI";
            return new ClearableRfiDto(ref == null ? "MANUAL" : ref, source,
                    ref == null ? null : Long.valueOf(ref), rs.getString("rfi_id"),
                    rs.getObject("inspection_date", LocalDate.class), rs.getObject("closed_date", LocalDate.class),
                    rs.getString("con_by"), rs.getString("engg_by"), rs.getBigDecimal("quantity"),
                    rs.getString("description"), rs.getString("status"), rs.getInt("other_activities"));
        });
    }

    // Locks the RFIs that may be rejected, so two activities sharing an RFI are cleared one after the other
    public void lockRfis(List<Long> rfiIds) {
        if (rfiIds.isEmpty()) return;
        jdbc.queryForList("select id from rfi_data where id in (:ids) order by id for update",
                new MapSqlParameterSource("ids", rfiIds), Long.class);
    }

    // Moves this activity's progress rows of the selected RFIs (and / or manual entries) into
    // p6_activity_actuals_clear. Returns the number of rows moved.
    public int clearProgress(Integer activityId, List<String> rfiRefs, boolean manual,
                             String clearType, String reason, String userId) {
        String sql = """
            with del as (
                delete from p6_activity_progress p
                where p.p6_activity_id_fk = :id
                  and (""" + rfiRef("p") + " in (:refs) or (:manual and " + rfiRef("p") + """
             is null))
                returning p.*
            )
            insert into p6_activity_actuals_clear
                   (p6_activity_id_fk, rfi_id_fk, progress_id, progress_date, completed_scope, remarks,
                    attachment_url, approval_datails_id_fk, mp_deployment, manpower_deployment,
                    progress_created_by, progress_created_date, clear_type, clear_reason, cleared_by, cleared_at)
            select p.p6_activity_id_fk, cast(""" + rfiRef("p") + """
             as bigint), p.progress_id, p.progress_date, p.completed_scope, p.remarks,
                   p.attachment_url, p.approval_datails_id_fk, p.mp_deployment, p.manpower_deployment,
                   p.created_by_user_id_fk, p.created_date, :clearType, :reason, :userId, now()
            from del p
            """;
        // "in ()" is not valid SQL, so an empty list becomes a value that never matches
        List<String> refs = rfiRefs.isEmpty() ? List.of("-") : rfiRefs;
        return jdbc.update(sql, new MapSqlParameterSource("id", activityId).addValue("refs", refs)
                .addValue("manual", manual).addValue("clearType", clearType)
                .addValue("reason", reason).addValue("userId", userId));
    }

    // completed = sum of the remaining progress (same rule as the RFI module)
    public void recalcCompleted(Integer activityId, String userId) {
        jdbc.update("""
            update p6_activities a
               set completed = coalesce((select cast(sum(p.completed_scope) as numeric)
                                         from p6_activity_progress p
                                         where p.p6_activity_id_fk = a.p6_activity_id), 0),
                   modified_by_user_id_fk = :userId, modified_date = now()
             where a.p6_activity_id = :id
            """, new MapSqlParameterSource("id", activityId).addValue("userId", userId));
    }

    // Progress rows (any activity) still created from this RFI
    public int progressLeftForRfi(Long rfiId) {
        Integer n = jdbc.queryForObject("select count(*) from p6_activity_progress where remarks = :remarks",
                new MapSqlParameterSource("remarks", "from RFI - " + rfiId), Integer.class);
        return n == null ? 0 : n;
    }

    // Closed RFI -> REJECTED. Inspection / closed dates, inspector, closer, remarks and quantity stay as they are.
    public int rejectRfi(Long rfiId, String reason, String userId) {
        return jdbc.update("""
            update rfi_data
               set status = 'REJECTED', rejection_reason = :reason, rejected_by = :userId,
                   rejected_at = now(), updated_at = now()
             where id = :id and status = 'INSPECTION_DONE' and coalesce(is_deleted, false) = false
            """, new MapSqlParameterSource("id", rfiId).addValue("reason", reason).addValue("userId", userId));
    }
}
