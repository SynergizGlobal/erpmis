package com.er.erbackend.repo;

import com.er.erbackend.DTO.AgreementHeader;
import com.er.erbackend.DTO.LoaExtraction;
import com.er.erbackend.DTO.LoaItem;
import com.er.erbackend.DTO.LoaSchedule;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Repository
public class LoaRepository {

    private final JdbcTemplate jdbc;

    public LoaRepository(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    @Transactional
    public void replaceAll(long docId, String projectId, String contractId, LoaExtraction e, String user) {
        deleteAll(docId);
        insertHeader(docId, e.header);

        Map<Integer, Long> scheduleIds = new HashMap<>();
        for (LoaSchedule s : e.schedules) {
            Long id = jdbc.queryForObject("""
                    INSERT INTO boq_loa_schedule (document_id, schedule_index, schedule_code_desc, schedule_type,
                        sor_directory, advt_value, bid_rate_percent, bid_direction, bid_amount, sch_bid_total,
                        validation_message)
                    VALUES (?,?,?,?,?,?,?,?,?,?,?) RETURNING id""", Long.class,
                    docId, s.index, s.codeDesc, s.type, s.sorDirectory, s.advtValue, s.bidRatePercent,
                    s.bidDirection, s.bidAmount, s.schBidTotal, s.validationMessage);
            scheduleIds.put(s.index, id);
        }
        for (LoaItem it : e.items) it.loaScheduleId = scheduleIds.get(it.scheduleIndex);
        insertItems(docId, projectId, contractId, e.items, user);
    }

    @Transactional
    public void replaceItems(long docId, String projectId, String contractId, List<LoaItem> items, String user) {
        jdbc.update("DELETE FROM boq_accepted_loa WHERE document_id = ?", docId);
        insertItems(docId, projectId, contractId, items, user);
    }

    public void deleteAll(long docId) {
        jdbc.update("DELETE FROM boq_accepted_loa WHERE document_id = ?", docId);
        jdbc.update("DELETE FROM boq_loa_schedule WHERE document_id = ?", docId);
        jdbc.update("DELETE FROM boq_agreement_header WHERE document_id = ?", docId);
    }

    private void insertHeader(long docId, AgreementHeader h) {
        jdbc.update("""
                INSERT INTO boq_agreement_header (document_id, tender_number, loa_number, loa_date, loa_amount,
                    pg_amount, tender_amount, rebate, contractor_name, contractor_code, bidding_style,
                    advt_total, sch_bid_total)
                VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)""",
                docId, h.tenderNumber, h.loaNumber, h.loaDate, h.loaAmount, h.pgAmount, h.tenderAmount, h.rebate,
                h.contractorName, h.contractorCode, h.biddingStyle, h.advtTotal, h.schBidTotal);
    }

    private void insertItems(long docId, String projectId, String contractId, List<LoaItem> items, String user) {
        jdbc.batchUpdate("""
                INSERT INTO boq_accepted_loa (document_id, loa_schedule_id, project_id, contract_id, serial_no,
                    boq_type, schedule_code_desc, schedule_type, sor_directory, chapter_name, item_type, item_code,
                    item_description, item_qty, qty_unit, unit_rate, basic_value, escl_percent, advt_value,
                    rate_type, bid_rate, above_below, accepted_rate, remarks, source_page, validation_status,
                    validation_message, is_active, created_by)
                VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
                items, 200, (ps, it) -> {
                    int i = 1;
                    ps.setLong(i++, docId);
                    if (it.loaScheduleId == null) ps.setNull(i++, java.sql.Types.BIGINT); else ps.setLong(i++, it.loaScheduleId);
                    ps.setString(i++, projectId);
                    ps.setString(i++, contractId);
                    ps.setInt(i++, it.serialNo);
                    ps.setString(i++, it.boqType);
                    ps.setString(i++, it.scheduleCodeDesc);
                    ps.setString(i++, it.scheduleType);
                    ps.setString(i++, it.sorDirectory);
                    ps.setString(i++, it.chapterName);
                    ps.setString(i++, it.itemType);
                    ps.setString(i++, it.itemCode);
                    ps.setString(i++, it.itemDescription);
                    ps.setBigDecimal(i++, it.itemQty);
                    ps.setString(i++, it.qtyUnit);
                    ps.setBigDecimal(i++, it.unitRate);
                    ps.setBigDecimal(i++, it.basicValue);
                    ps.setBigDecimal(i++, it.esclPercent == null ? BigDecimal.ZERO : it.esclPercent);
                    ps.setBigDecimal(i++, it.advtValue);
                    ps.setString(i++, it.rateType);
                    ps.setBigDecimal(i++, it.bidRate);
                    ps.setString(i++, it.aboveBelow);
                    ps.setBigDecimal(i++, it.acceptedRate);
                    ps.setString(i++, it.remarks);
                    ps.setInt(i++, it.sourcePage);
                    ps.setString(i++, it.validationStatus == null ? "OK" : it.validationStatus);
                    ps.setString(i++, it.validationMessage);
                    ps.setBoolean(i++, it.active);
                    ps.setString(i++, user);
                });
    }

    public AgreementHeader findHeader(long docId) {
        List<AgreementHeader> l = jdbc.query("SELECT * FROM boq_agreement_header WHERE document_id = ?", (rs, n) -> {
            AgreementHeader h = new AgreementHeader();
            h.id = rs.getLong("id"); h.documentId = docId;
            h.tenderNumber = rs.getString("tender_number"); h.loaNumber = rs.getString("loa_number");
            h.loaDate = rs.getString("loa_date"); h.loaAmount = rs.getBigDecimal("loa_amount");
            h.pgAmount = rs.getBigDecimal("pg_amount"); h.tenderAmount = rs.getBigDecimal("tender_amount");
            h.rebate = rs.getBigDecimal("rebate"); h.contractorName = rs.getString("contractor_name");
            h.contractorCode = rs.getString("contractor_code"); h.biddingStyle = rs.getString("bidding_style");
            h.advtTotal = rs.getBigDecimal("advt_total"); h.schBidTotal = rs.getBigDecimal("sch_bid_total");
            return h;
        }, docId);
        return l.isEmpty() ? null : l.get(0);
    }

    public List<LoaSchedule> findSchedules(long docId) {
        return jdbc.query("SELECT * FROM boq_loa_schedule WHERE document_id = ? ORDER BY schedule_index", (rs, n) -> {
            LoaSchedule s = new LoaSchedule();
            s.id = rs.getLong("id"); s.documentId = docId; s.index = rs.getInt("schedule_index");
            s.codeDesc = rs.getString("schedule_code_desc"); s.type = rs.getString("schedule_type");
            s.sorDirectory = rs.getString("sor_directory"); s.advtValue = rs.getBigDecimal("advt_value");
            s.bidRatePercent = rs.getBigDecimal("bid_rate_percent"); s.bidDirection = rs.getString("bid_direction");
            s.bidAmount = rs.getBigDecimal("bid_amount"); s.schBidTotal = rs.getBigDecimal("sch_bid_total");
            s.validationMessage = rs.getString("validation_message");
            return s;
        }, docId);
    }

    public List<LoaItem> findItems(long docId) {
        return jdbc.query("""
                SELECT l.*, s.schedule_index FROM boq_accepted_loa l
                  LEFT JOIN boq_loa_schedule s ON s.id = l.loa_schedule_id
                 WHERE l.document_id = ? ORDER BY s.schedule_index NULLS LAST, l.serial_no, l.id""", (rs, n) -> {
            LoaItem it = new LoaItem();
            it.id = rs.getLong("id"); it.documentId = docId;
            it.projectId = rs.getString("project_id"); it.contractId = rs.getString("contract_id");
            long sid = rs.getLong("loa_schedule_id"); it.loaScheduleId = rs.wasNull() ? null : sid;
            it.scheduleIndex = rs.getInt("schedule_index"); it.serialNo = rs.getInt("serial_no");
            it.boqType = rs.getString("boq_type"); it.scheduleCodeDesc = rs.getString("schedule_code_desc");
            it.scheduleType = rs.getString("schedule_type"); it.sorDirectory = rs.getString("sor_directory");
            it.chapterName = rs.getString("chapter_name"); it.itemType = rs.getString("item_type");
            it.itemCode = rs.getString("item_code"); it.itemDescription = rs.getString("item_description");
            it.itemQty = rs.getBigDecimal("item_qty"); it.qtyUnit = rs.getString("qty_unit");
            it.unitRate = rs.getBigDecimal("unit_rate"); it.basicValue = rs.getBigDecimal("basic_value");
            it.esclPercent = rs.getBigDecimal("escl_percent"); it.advtValue = rs.getBigDecimal("advt_value");
            it.rateType = rs.getString("rate_type"); it.bidRate = rs.getBigDecimal("bid_rate");
            it.aboveBelow = rs.getString("above_below"); it.acceptedRate = rs.getBigDecimal("accepted_rate");
            it.remarks = rs.getString("remarks"); it.sourcePage = rs.getInt("source_page");
            it.validationStatus = rs.getString("validation_status"); it.validationMessage = rs.getString("validation_message");
            it.active = rs.getBoolean("is_active");
            return it;
        }, docId);
    }
}