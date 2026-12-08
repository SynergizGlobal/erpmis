package com.er.erbackend.repo;

import com.er.erbackend.DTO.ScheduleGRow;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Repository
public class ScheduleGRepository {

    private final JdbcTemplate jdbc;

    public ScheduleGRepository(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    @Transactional
    public void replaceAll(long docId, String projectId, String contractId, List<ScheduleGRow> rows, String user) {
        jdbc.update("DELETE FROM boq_schedule_g WHERE document_id = ?", docId);
        jdbc.batchUpdate("""
                INSERT INTO boq_schedule_g (document_id, project_id, contract_id, boq_item, schedule_weight,
                    department, dept_weight, item_category, item_category_applicable, item_sub_category, item_weight,
                    payment_stage, payment_stage_weight, payment_basis, measurement_unit, remarks, is_deleted_item,
                    source_page, validation_status, validation_message, is_active, created_by)
                VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
                rows, 200, (ps, r) -> {
                    int i = 1;
                    ps.setLong(i++, docId);
                    ps.setString(i++, projectId);
                    ps.setString(i++, contractId);
                    ps.setString(i++, r.boqItem);
                    ps.setBigDecimal(i++, r.scheduleWeight);
                    ps.setString(i++, r.department);
                    ps.setBigDecimal(i++, r.deptWeight);
                    ps.setString(i++, r.itemCategory);
                    ps.setString(i++, r.itemCategoryApplicable);
                    ps.setString(i++, r.itemSubCategory);
                    ps.setBigDecimal(i++, r.itemWeight);
                    ps.setString(i++, r.paymentStage);
                    ps.setBigDecimal(i++, r.paymentStageWeight);
                    ps.setString(i++, r.paymentBasis);
                    ps.setString(i++, r.measurementUnit);
                    ps.setString(i++, r.remarks);
                    ps.setBoolean(i++, r.deletedItem);
                    ps.setInt(i++, r.sourcePage);
                    ps.setString(i++, r.validationStatus == null ? "OK" : r.validationStatus);
                    ps.setString(i++, r.validationMessage);
                    ps.setBoolean(i++, r.active);
                    ps.setString(i++, user);
                });
    }

    public void deleteAll(long docId) {
        jdbc.update("DELETE FROM boq_schedule_g WHERE document_id = ?", docId);
    }

    public List<ScheduleGRow> findAll(long docId) {
        return jdbc.query("SELECT * FROM boq_schedule_g WHERE document_id = ? ORDER BY id", (rs, n) -> {
            ScheduleGRow r = new ScheduleGRow();
            r.id = rs.getLong("id"); r.documentId = docId;
            r.projectId = rs.getString("project_id"); r.contractId = rs.getString("contract_id");
            r.boqItem = rs.getString("boq_item"); r.scheduleWeight = rs.getBigDecimal("schedule_weight");
            r.department = rs.getString("department"); r.deptWeight = rs.getBigDecimal("dept_weight");
            r.itemCategory = rs.getString("item_category");
            r.itemCategoryApplicable = rs.getString("item_category_applicable");
            r.itemSubCategory = rs.getString("item_sub_category"); r.itemWeight = rs.getBigDecimal("item_weight");
            r.paymentStage = rs.getString("payment_stage"); r.paymentStageWeight = rs.getBigDecimal("payment_stage_weight");
            r.paymentBasis = rs.getString("payment_basis"); r.measurementUnit = rs.getString("measurement_unit");
            r.totalWeight = rs.getBigDecimal("total_weight"); r.remarks = rs.getString("remarks");
            r.deletedItem = rs.getBoolean("is_deleted_item"); r.sourcePage = rs.getInt("source_page");
            r.validationStatus = rs.getString("validation_status"); r.validationMessage = rs.getString("validation_message");
            r.active = rs.getBoolean("is_active");
            return r;
        }, docId);
    }
}