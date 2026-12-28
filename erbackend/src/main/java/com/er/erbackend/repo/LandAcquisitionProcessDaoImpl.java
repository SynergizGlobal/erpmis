package com.er.erbackend.repo;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import javax.sql.DataSource;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.BeanPropertyRowMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.Date;
import java.util.List;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;

import javax.sql.DataSource;
import org.apache.log4j.Logger;

import com.er.erbackend.DTO.LandAcquisition;
import com.er.erbackend.common.CommonConstants;
import com.er.erbackend.DTO.ForestLand;
import com.er.erbackend.DTO.GovernmentLand;
import com.er.erbackend.DTO.LandAcquisitionProcess;
import com.er.erbackend.DTO.PrivateLand;
import com.er.erbackend.common.DateParser;
import com.er.erbackend.entity.Project;
import com.fasterxml.jackson.databind.ObjectMapper;


@Repository
public class LandAcquisitionProcessDaoImpl implements LandAcquisitionProcessDAO {
	   @Autowired
	    private JdbcTemplate jdbcTemplate;

	    @Autowired
	    private DataSource dataSource;

	    // Insert main record with child records
	    @Override
	    public boolean insertLandAcquisitionProcess(
	            LandAcquisitionProcess process) throws Exception {

	        Connection con = null;

	        PreparedStatement psMain = null;
	        PreparedStatement psUpdateLaId = null;

	        ResultSet rs = null;

	        boolean flag = false;

	        try {

	            con = dataSource.getConnection();
	            con.setAutoCommit(false);

	            /* =====================================================
	               1. INSERT MAIN LAND ACQUISITION PROCESS
	               ===================================================== */

	            // CONFIRMED via information_schema: submission_of_proposal_to_gm, approval_of_gm,
	            // draft_letter_to_con_for_approval_rp, date_of_approval_of_construction_rp,
	            // date_of_uploading_of_gazette_notification_rp, publication_in_gazette_rp are all
	            // character varying(50) -- NOT date columns. Plain "?" is correct; no CAST needed.
	            String insertMain =
"INSERT INTO land_acquisition_process ("
        + "project_id, status, "
        + "submission_of_proposal_to_gm, "
        + "approval_of_gm, "
        + "draft_letter_to_con_for_approval_rp, "
        + "date_of_approval_of_construction_rp, "
        + "date_of_uploading_of_gazette_notification_rp, "
        + "publication_in_gazette_rp, "
        + "la_file_type"
        + ") values (?, ?, ?, ?, ?, ?, ?, ?, ?)";

	            	// ✅ STEP 1 — prepare the statement
	            	psMain = con.prepareStatement(insertMain, Statement.RETURN_GENERATED_KEYS);

	            	// ✅ STEP 2 — set values (unchanged: CAST/NULLIF in SQL handles the type conversion)
	            	psMain.setString(1, process.getProjectId());
	            	psMain.setString(2, process.getStatus());
	            	psMain.setString(3, convertDate(process.getSubmissionOfProposalToGM()));
	            	psMain.setString(4, convertDate(process.getApprovalOfGM()));
	            	psMain.setString(5, convertDate(process.getDraftLetterToConForApprovalRP()));
	            	psMain.setString(6, convertDate(process.getDateOfApprovalOfConstructionRP()));
	            	psMain.setString(7, convertDate(process.getDateOfUploadingOfGazetteNotificationRP()));
	            	psMain.setString(8, convertDate(process.getPublicationInGazetteRP()));
	            	psMain.setString(9, process.getLaFileType());

	            	// ✅ STEP 3 — execute
	            	psMain.executeUpdate();

	            	// ✅ STEP 4 — get generated keys
	            	rs = psMain.getGeneratedKeys();
	            	if (rs.next()) {
	            	    process.setId(rs.getLong(1));
	            	} else {
	            	    throw new Exception("Failed to generate land acquisition process ID");
	            	}
	            /* =====================================================
	               3. GENERATE LA ID
	               ===================================================== */

	            String laId =
	                    generateLaId(con, process.getProjectId());

	            process.setLapId(laId);

	            /* =====================================================
	               4. UPDATE GENERATED la_id
	               ===================================================== */

	            String updateLaId =
	                    "UPDATE land_acquisition_process " +
	                    "SET lap_id=? WHERE id=?";

	            psUpdateLaId = con.prepareStatement(updateLaId);

	            psUpdateLaId.setString(1, laId);

	            psUpdateLaId.setLong(2, process.getId());

	            psUpdateLaId.executeUpdate();
	            
	            

	            /* =====================================================
	               5. INSERT PRIVATE LANDS
	               ===================================================== */
	                  
	            insertPrivateLands(con, process);
	        
	            /* =====================================================
	               6. INSERT GOVERNMENT LANDS
	               ===================================================== */

	            insertGovernmentLands(con, process);

	            /* =====================================================
	               7. INSERT FOREST LANDS
	               ===================================================== */

	            insertForestLands(con, process);
	            saveDeletedSections(con, process.getLapId(), process.getDeletedSections());

	            /* =====================================================
	               8. COMMIT
	               ===================================================== */

	            con.commit();

	            flag = true;

	        } catch (Exception e) {

	            if (con != null) {
	                con.rollback();
	            }

	            e.printStackTrace();

	            throw e;

	        } finally {

	            if (rs != null) {
	                rs.close();
	            }

	            if (psMain != null) {
	                psMain.close();
	            }

	            if (psUpdateLaId != null) {
	                psUpdateLaId.close();
	            }

	            if (con != null) {
	                con.close();
	            }
	        }

	        return flag;
	    }
	    
	    private String generateLaId(Connection con, String projectId) throws SQLException {

	        String sql =
	            "SELECT COALESCE(MAX(CAST(SUBSTRING(lap_id, LENGTH(?)+6, 3) AS INTEGER)), 0) + 1 " +
	            "FROM land_acquisition_process WHERE project_id = ?";

	        try (PreparedStatement ps = con.prepareStatement(sql)) {
	            ps.setString(1, projectId);
	            ps.setString(2, projectId);

	            ResultSet rs = ps.executeQuery();
	            if (rs.next()) {
	                int nextNo = rs.getInt(1);
	                return projectId + "-LAP-" + String.format("%03d", nextNo);
	            }
	        }
	        return null;
	    }
	    
	 // Add this helper method to LandAcquisitionProcessDaoImpl
	    private String convertDate(String dateStr) {
	        if (dateStr == null || dateStr.trim().isEmpty()) return null;

	        // already yyyy-MM-dd → store as is
	        if (dateStr.matches("\\d{4}-\\d{2}-\\d{2}")) {
	            return dateStr;
	        }

	        // dd-MM-yyyy → convert to yyyy-MM-dd for DB storage
	        if (dateStr.matches("\\d{2}-\\d{2}-\\d{4}")) {
	            String[] parts = dateStr.split("-");
	            return parts[2] + "-" + parts[1] + "-" + parts[0];
	        }

	        return dateStr;
	    }
	 

	    private void insertPrivateLands(Connection con, LandAcquisitionProcess process) throws Exception {

	        if (process.getPrivateLands() == null || process.getPrivateLands().isEmpty()) {
	            System.out.println("No Private Lands to insert");
	            return;
	        }

	        // FIX: section_length_km is DOUBLE PRECISION (confirmed by the error you hit).
	        // FIX: section_tdc, cala_appointment_date, issuance_20a..20h, final_handover_date
	        // are DATE columns. All were being bound as raw strings via setString() with a plain "?",
	        // which Postgres refuses to implicitly cast. Wrapped each in CAST(NULLIF(?, '') AS TYPE).
	        String sql =
	        	    "INSERT INTO private_land (" +
	        	    "  lap_id_fk," +
	        	    "  section, section_length_km, section_tdc, station_start, station_end," +
	        	    "  state, sub_division, district, taluka, village, collector," +
	        	    "  area_required, area_acquired, length_required_km, length_acquired," +
	        	    "  chainage_from, chainage_to, proposal_submission_length, proposal_submission_area, survey_numbers," +
	        	    "  cala_name, cala_designation, cala_appointment_date," +
	        	    "  issuance_20a, status_20a, remarks_20a," +
	        	    "  issuance_20b, status_20b, remarks_20b," +
	        	    "  issuance_20c, status_20c, remarks_20c," +
	        	    "  issuance_20d, status_20d, remarks_20d," +
	        	    "  issuance_20e, status_20e, remarks_20e," +
	        	    "  issuance_20f, status_20f, remarks_20f," +
	        	    "  issuance_20h, status_20h, remarks_20h," +
	        	    "  final_handover_date, status_final_handover, remarks_final_handover," +
	        	    "  grievance_survey_nos," +
	        	    "  private_act_type," +                                          // NEW
	        	    "  stage_11_date, stage_11_status, stage_11_remarks," +          // NEW
	        	    "  stage_15_date, stage_15_status, stage_15_remarks," +          // NEW
	        	    "  stage_19_date, stage_19_status, stage_19_remarks," +          // NEW
	        	    "  stage_21_date, stage_21_status, stage_21_remarks," +          // NEW
	        	    "  stage_23_date, stage_23_status, stage_23_remarks," +          // NEW
	        	    "  stage_25_date, stage_25_status, stage_25_remarks," +
	        	    "  land_plan_file_name, jm_sheet_file_name" +           
	        	    ") VALUES (" +
	        	    "  ?," +                                              // lap_id_fk
	        	    "  ?,CAST(NULLIF(?, '') AS DOUBLE PRECISION),CAST(NULLIF(?, '') AS DATE),?,?," +
	        	    "  ?,?,?,?,?,?," +
	        	    "  ?,?,?,?," +
	        	    "  ?,?,?,?,?," +
	        	    "  ?,?,CAST(NULLIF(?, '') AS DATE)," +
	        	    "  CAST(NULLIF(?, '') AS DATE),?,?," +                // 20a
	        	    "  CAST(NULLIF(?, '') AS DATE),?,?," +                // 20b
	        	    "  CAST(NULLIF(?, '') AS DATE),?,?," +                // 20c
	        	    "  CAST(NULLIF(?, '') AS DATE),?,?," +                // 20d
	        	    "  CAST(NULLIF(?, '') AS DATE),?,?," +                // 20e
	        	    "  CAST(NULLIF(?, '') AS DATE),?,?," +                // 20f
	        	    "  CAST(NULLIF(?, '') AS DATE),?,?," +                // 20h
	        	    "  CAST(NULLIF(?, '') AS DATE),?,?," +                // final handover
	        	    "  ?," +                                               // grievance_survey_nos
	        	    "  ?," +                                               // private_act_type
	        	    "  CAST(NULLIF(?, '') AS DATE),?,?," +                // stage_11
	        	    "  CAST(NULLIF(?, '') AS DATE),?,?," +                // stage_15
	        	    "  CAST(NULLIF(?, '') AS DATE),?,?," +                // stage_19
	        	    "  CAST(NULLIF(?, '') AS DATE),?,?," +                // stage_21
	        	    "  CAST(NULLIF(?, '') AS DATE),?,?," +                // stage_23
	        	    "  CAST(NULLIF(?, '') AS DATE),?,?," +                 // stage_25
	        	    "  ?,?" +                                              // land_plan_file_name, jm_sheet_file_name	        	    
	        	    ")";

	        	try (PreparedStatement ps = con.prepareStatement(sql)) {

	        	    for (PrivateLand pl : process.getPrivateLands()) {

	        	        int i = 1;

	        	        ps.setString(i++, process.getLapId());
	        	        ps.setString(i++, pl.getSection());
	        	        ps.setString(i++, pl.getSectionLengthKm() != null ? pl.getSectionLengthKm().toString() : null);
	        	        ps.setString(i++, convertDate(pl.getSectionTdc()));
	        	        ps.setString(i++, pl.getStationStart());
	        	        ps.setString(i++, pl.getStationEnd());
	        	        ps.setString(i++, pl.getState());
	        	        ps.setString(i++, pl.getSubDivision());
	        	        ps.setString(i++, pl.getDistrict());
	        	        ps.setString(i++, pl.getTaluka());
	        	        ps.setString(i++, pl.getVillage());
	        	        ps.setString(i++, pl.getCollector());

	        	        if (pl.getAreaRequired() != null && !pl.getAreaRequired().isEmpty()) {
	        	            try { ps.setDouble(i, Double.parseDouble(pl.getAreaRequired())); }
	        	            catch (NumberFormatException e) { ps.setNull(i, java.sql.Types.DOUBLE); }
	        	        } else { ps.setNull(i, java.sql.Types.DOUBLE); }
	        	        i++;

	        	        if (pl.getAreaAcquired() != null) ps.setFloat(i++, pl.getAreaAcquired());
	        	        else ps.setNull(i++, java.sql.Types.FLOAT);

	        	        if (pl.getLengthRequiredKm() != null) ps.setFloat(i++, pl.getLengthRequiredKm());
	        	        else ps.setNull(i++, java.sql.Types.FLOAT);

	        	        if (pl.getLengthAcquired() != null) ps.setFloat(i++, pl.getLengthAcquired());
	        	        else ps.setNull(i++, java.sql.Types.FLOAT);

	        	        ps.setString(i++, pl.getChainageFrom());
	        	        ps.setString(i++, pl.getChainageTo());
	        	        ps.setString(i++, pl.getProposalSubmissionLength());
	        	        ps.setString(i++, pl.getProposalSubmissionArea());
	        	        ps.setString(i++, pl.getSurveyNumbers());

	        	        ps.setString(i++, pl.getCalaName());
	        	        ps.setString(i++, pl.getCalaDesignation());
	        	        ps.setString(i++, convertDate(pl.getCalaAppointmentDate()));

	        	        ps.setString(i++, convertDate(pl.getIssuance20a()));
	        	        ps.setString(i++, pl.getStatus20a());
	        	        ps.setString(i++, pl.getRemarks20a());

	        	        ps.setString(i++, convertDate(pl.getIssuance20b()));
	        	        ps.setString(i++, pl.getStatus20b());
	        	        ps.setString(i++, pl.getRemarks20b());

	        	        ps.setString(i++, convertDate(pl.getIssuance20c()));
	        	        ps.setString(i++, pl.getStatus20c());
	        	        ps.setString(i++, pl.getRemarks20c());

	        	        ps.setString(i++, convertDate(pl.getIssuance20d()));
	        	        ps.setString(i++, pl.getStatus20d());
	        	        ps.setString(i++, pl.getRemarks20d());

	        	        ps.setString(i++, convertDate(pl.getIssuance20e()));
	        	        ps.setString(i++, pl.getStatus20e());
	        	        ps.setString(i++, pl.getRemarks20e());

	        	        ps.setString(i++, convertDate(pl.getIssuance20f()));
	        	        ps.setString(i++, pl.getStatus20f());
	        	        ps.setString(i++, pl.getRemarks20f());

	        	        ps.setString(i++, convertDate(pl.getIssuance20h()));
	        	        ps.setString(i++, pl.getStatus20h());
	        	        ps.setString(i++, pl.getRemarks20h());

	        	        ps.setString(i++, convertDate(pl.getFinalHandoverDate()));
	        	        ps.setString(i++, pl.getStatusFinalHandover());
	        	        ps.setString(i++, pl.getRemarksFinalHandover());
	        	        ps.setString(i++, pl.getGrievanceSurveyNos());

	        	        // NEW — act type
	        	        ps.setString(i++, pl.getPrivateActType());

	        	        // NEW — RFCTLARR stages
	        	        ps.setString(i++, convertDate(pl.getStage11Date()));
	        	        ps.setString(i++, pl.getStage11Status()); 
	        	        ps.setString(i++, pl.getStage11Remarks());

	        	        ps.setString(i++, convertDate(pl.getStage15Date()));
	        	        ps.setString(i++, pl.getStage15Status());
	        	        ps.setString(i++, pl.getStage15Remarks());

	        	        ps.setString(i++, convertDate(pl.getStage19Date()));
	        	        ps.setString(i++, pl.getStage19Status());
	        	        ps.setString(i++, pl.getStage19Remarks());

	        	        ps.setString(i++, convertDate(pl.getStage21Date()));
	        	        ps.setString(i++, pl.getStage21Status());
	        	        ps.setString(i++, pl.getStage21Remarks());

	        	        ps.setString(i++, convertDate(pl.getStage23Date()));
	        	        ps.setString(i++, pl.getStage23Status());
	        	        ps.setString(i++, pl.getStage23Remarks());

	        	        ps.setString(i++, convertDate(pl.getStage25Date()));
	        	        ps.setString(i++, pl.getStage25Status());
	        	        ps.setString(i++, pl.getStage25Remarks());
	        	        
	        	        String lp = saveLandPdf(process, pl.getLandPlanFileKey(), "PRIVATE_LP");
	        	        String jm = saveLandPdf(process, pl.getJmSheetFileKey(), "PRIVATE_JM");
	        	        ps.setString(i++, lp != null ? lp : keepSavedName(pl.getLandPlanFileName()));
	        	        ps.setString(i++, jm != null ? jm : keepSavedName(pl.getJmSheetFileName()));

	        	        ps.addBatch();
	        	    }

	        	    ps.executeBatch();
	        	    System.out.println("Private lands inserted: " + process.getPrivateLands().size());
	        	}
	    }

	    private void insertGovernmentLands(Connection con, LandAcquisitionProcess process) throws Exception {

	        if (process.getGovernmentLands() == null || process.getGovernmentLands().isEmpty()) {
	            System.out.println("No Government Lands to insert");
	            return;
	        }

	        // FIX: section_length_km -> DOUBLE PRECISION cast.
	        // FIX: section_tdc, cala_appointment_date, proposal_submission, letter_of_payment,
	        // valuation_date, payment_date, land_transfer -> DATE cast.
	        String sql =
	            "INSERT INTO government_land (" +
	            "  lap_id_fk," +
	            "  section, section_length_km, section_tdc, station_start, station_end," +
	            "  state, sub_division, district, taluka, village, collector," +
	            "  area_required, area_acquired, length_required_km, length_acquired," +
	            "  chainage_from, chainage_to, proposal_submission_length, proposal_submission_area, survey_numbers," +
	            "  cala_name, cala_designation, cala_appointment_date," +
	            "  proposal_submission, letter_of_payment, amount_demanded," +
	            "  noc, valuation_date, payment, payment_date, land_transfer," +
	            "  land_plan_file_name, jm_sheet_file_name" +
	            ") VALUES (" +
	            "  ?," +                                              // lap_id_fk
	            "  ?,CAST(NULLIF(?, '') AS DOUBLE PRECISION),CAST(NULLIF(?, '') AS DATE),?,?," + // section, section_length_km, section_tdc, station_start, station_end
	            "  ?,?,?,?,?,?," +                                    // state to collector
	            "  ?,?,?,?," +                                        // area/length required & acquired
	            "  ?,?,?,?,?," +                                      // chainage_from, chainage_to, proposal_submission_length/area, survey_numbers
	            "  ?,?,CAST(NULLIF(?, '') AS DATE)," +                // CALA
	            "  CAST(NULLIF(?, '') AS DATE),CAST(NULLIF(?, '') AS DATE),?," + // proposal_submission, letter_of_payment, amount_demanded
	            "  ?,CAST(NULLIF(?, '') AS DATE),?,CAST(NULLIF(?, '') AS DATE),CAST(NULLIF(?, '') AS DATE)," + // noc, valuation_date, payment, payment_date, land_transfer
	            "  ?,?" +                                              // land_plan_file_name, jm_sheet_file_name
	            ")";

	        try (PreparedStatement ps = con.prepareStatement(sql)) {

	            for (GovernmentLand gl : process.getGovernmentLands()) {

	                int i = 1;

	                ps.setString(i++, process.getLapId());                          // lap_id_fk

	                ps.setString(i++, gl.getSection());                            // section
	                ps.setString(i++, gl.getSectionLengthKm() != null             // section_length_km (cast in SQL)
	                        ? gl.getSectionLengthKm().toString() : null);
	                ps.setString(i++, convertDate(gl.getSectionTdc()));           // section_tdc (cast in SQL)
	                ps.setString(i++, gl.getStationStart());                       // station_start
	                ps.setString(i++, gl.getStationEnd());                         // station_end

	                ps.setString(i++, gl.getState());                              // state
	                ps.setString(i++, gl.getSubDivision());                        // sub_division
	                ps.setString(i++, gl.getDistrict());                           // district
	                ps.setString(i++, gl.getTaluka());                             // taluka
	                ps.setString(i++, gl.getVillage());                            // village
	                ps.setString(i++, gl.getCollector());                          // collector

	                // area_required (String → Double)
	                if (gl.getAreaRequired() != null && !gl.getAreaRequired().isEmpty()) {
	                    try { ps.setDouble(i, Double.parseDouble(gl.getAreaRequired())); }
	                    catch (NumberFormatException e) { ps.setNull(i, java.sql.Types.DOUBLE); }
	                } else { ps.setNull(i, java.sql.Types.DOUBLE); }
	                i++;

	                // area_acquired
	                if (gl.getAreaAcquired() != null) ps.setFloat(i++, gl.getAreaAcquired());
	                else ps.setNull(i++, java.sql.Types.FLOAT);

	                // length_required_km
	                if (gl.getLengthRequiredKm() != null) ps.setFloat(i++, gl.getLengthRequiredKm());
	                else ps.setNull(i++, java.sql.Types.FLOAT);

	                // length_acquired
	                if (gl.getLengthAcquired() != null) ps.setFloat(i++, gl.getLengthAcquired());
	                else ps.setNull(i++, java.sql.Types.FLOAT);

	                ps.setString(i++, gl.getChainageFrom());                       // chainage_from
	                ps.setString(i++, gl.getChainageTo());                         // chainage_to
	                ps.setString(i++, gl.getProposalSubmissionLength());        // proposal_submission_length
	                ps.setString(i++, gl.getProposalSubmissionArea());          // proposal_submission_area
	                ps.setString(i++, gl.getSurveyNo());                        // survey_numbers    

	                ps.setString(i++, gl.getCalaName());                           // CALA_Name
	                ps.setString(i++, gl.getCalaDesignation());                    // CALA_Designation
	                ps.setString(i++, convertDate(gl.getCalaAppointmentDate()));       // CALA_Appointment_Date (cast in SQL)
	                ps.setString(i++, convertDate(gl.getProposalSubmission()));        // proposal_submission (cast in SQL)
	                ps.setString(i++, convertDate(gl.getLetterOfPayment()));           // letter_of_payment (cast in SQL)

	                // amount_demanded (Double)
	                if (gl.getAmountDemanded() != null) ps.setDouble(i++, gl.getAmountDemanded());
	                else ps.setNull(i++, java.sql.Types.DOUBLE);

	                ps.setString(i++, gl.getNoc());                                // noc
	                ps.setString(i++, convertDate(gl.getValuationDate()));         // valuation_date (cast in SQL)
	                // payment (Double)
	                if (gl.getPayment() != null) ps.setDouble(i++, gl.getPayment());
	                else ps.setNull(i++, java.sql.Types.DOUBLE);

	                ps.setString(i++, convertDate(gl.getPaymentDate()));               // payment_date (cast in SQL)
	                ps.setString(i++, convertDate(gl.getLandTransfer()));              // land_transfer (cast in SQL)
	                String lp = saveLandPdf(process, gl.getLandPlanFileKey(), "GOVT_LP");
	                String jm = saveLandPdf(process, gl.getJmSheetFileKey(), "GOVT_JM");
	                ps.setString(i++, lp != null ? lp : keepSavedName(gl.getLandPlanFileName()));
	                ps.setString(i++, jm != null ? jm : keepSavedName(gl.getJmSheetFileName()));

	                ps.addBatch();
	            }

	            ps.executeBatch();
	            System.out.println("Government lands inserted: " + process.getGovernmentLands().size());
	        }
	    }

	    private void insertForestLands(Connection con, LandAcquisitionProcess process) throws Exception {

	        if (process.getForestLands() == null || process.getForestLands().isEmpty()) {
	            System.out.println("No Forest Lands to insert");
	            return;
	        }

	        // FIX: section_length_km -> DOUBLE PRECISION cast.
	        // FIX: section_tdc, cala_appointment_date, submission_of_proposal, physical_verification,
	        // first_stage_clearance, payment_date, possession -> DATE cast.
	        String sql =
	            "INSERT INTO forest_land (" +
	            "  lap_id_fk," +
	            "  section, section_length_km, section_tdc, station_start, station_end," +
	            "  state, sub_division, district, taluka, village, collector," +
	            "  area_required, area_acquired, length_required_km, length_acquired," +
	            "  chainage_from, chainage_to, proposal_submission_length, proposal_submission_area, survey_numbers," +
	            "  cala_name, cala_designation, cala_appointment_date," +
	            "  submission_of_proposal, physical_verification, first_stage_clearance," +
	            "  valuation, payment, payment_date, possession," +
	            "  land_plan_file_name, jm_sheet_file_name" +
	            ") VALUES (" +
	            "  ?," +                                              // lap_id_fk
	            "  ?,CAST(NULLIF(?, '') AS DOUBLE PRECISION),CAST(NULLIF(?, '') AS DATE),?,?," + // section, section_length_km, section_tdc, station_start, station_end
	            "  ?,?,?,?,?,?," +                                    // state to collector
	            "  ?,?,?,?," +                                        // area/length required & acquired
	            "  ?,?,?,?,?," +                                      // chainage_from, chainage_to, proposal_submission_length/area, survey_numbers
	            "  ?,?,CAST(NULLIF(?, '') AS DATE)," +                // CALA
	            "  CAST(NULLIF(?, '') AS DATE),CAST(NULLIF(?, '') AS DATE),CAST(NULLIF(?, '') AS DATE)," + // submission_of_proposal, physical_verification, first_stage_clearance
	            "  ?,?,CAST(NULLIF(?, '') AS DATE),CAST(NULLIF(?, '') AS DATE)," +  // valuation, payment, payment_date, possession
	            "  ?,?" +                                              // land_plan_file_name, jm_sheet_file_name
	            ")";

	        try (PreparedStatement ps = con.prepareStatement(sql)) {

	            for (ForestLand fl : process.getForestLands()) {

	                int i = 1;

	                ps.setString(i++, process.getLapId());                          // lap_id_fk

	                ps.setString(i++, fl.getSection());                            // section
	                ps.setString(i++, fl.getSectionLengthKm() != null             // section_length_km (cast in SQL)
	                        ? fl.getSectionLengthKm().toString() : null);
	                ps.setString(i++, convertDate(fl.getSectionTdc()));            // section_tdc (cast in SQL)
	                ps.setString(i++, fl.getStationStart());                       // station_start
	                ps.setString(i++, fl.getStationEnd());                         // station_end

	                ps.setString(i++, fl.getState());                              // state
	                ps.setString(i++, fl.getSubDivision());                        // sub_division
	                ps.setString(i++, fl.getDistrict());                           // district
	                ps.setString(i++, fl.getTaluka());                             // taluka
	                ps.setString(i++, fl.getVillage());                            // village
	                ps.setString(i++, fl.getCollector());                          // collector

	                // area_required (String → Double)
	                if (fl.getAreaRequired() != null && !fl.getAreaRequired().isEmpty()) {
	                    try { ps.setDouble(i, Double.parseDouble(fl.getAreaRequired())); }
	                    catch (NumberFormatException e) { ps.setNull(i, java.sql.Types.DOUBLE); }
	                } else { ps.setNull(i, java.sql.Types.DOUBLE); }
	                i++;
	                // area_acquired
	                if (fl.getAreaAcquired() != null) ps.setFloat(i++, fl.getAreaAcquired());
	                else ps.setNull(i++, java.sql.Types.FLOAT);

	                // length_required_km
	                if (fl.getLengthRequiredKm() != null) ps.setFloat(i++, fl.getLengthRequiredKm());
	                else ps.setNull(i++, java.sql.Types.FLOAT);

	                // length_acquired
	                if (fl.getLengthAcquired() != null) ps.setFloat(i++, fl.getLengthAcquired());
	                else ps.setNull(i++, java.sql.Types.FLOAT);

	                ps.setString(i++, fl.getChainageFrom());                       // chainage_from
	                ps.setString(i++, fl.getChainageTo());                         // chainage_to
	                ps.setString(i++, fl.getProposalSubmissionLength()); 
	                ps.setString(i++, fl.getProposalSubmissionArea());
	                ps.setString(i++, fl.getSurveyNumbers());
	                

	                ps.setString(i++, fl.getCalaName());                           
	                ps.setString(i++, fl.getCalaDesignation());                   
	                ps.setString(i++, convertDate(fl.getCalaAppointmentDate()));    
	                ps.setString(i++, convertDate(fl.getSubmissionOfProposal()));      
	                ps.setString(i++, convertDate(fl.getPhysicalVerification()));     
	                ps.setString(i++, convertDate(fl.getFirstStageClearance()));      
	                // valuation (Double)
	                if (fl.getValuation() != null) ps.setDouble(i++, fl.getValuation());
	                else ps.setNull(i++, java.sql.Types.DOUBLE);

	                // payment (Double)
	                if (fl.getPayment() != null) ps.setDouble(i++, fl.getPayment());
	                else ps.setNull(i++, java.sql.Types.DOUBLE);

	                ps.setString(i++, convertDate(fl.getPaymentDate()));               
	                ps.setString(i++, convertDate(fl.getPossession()));
	                
	                String lp = saveLandPdf(process, fl.getLandPlanFileKey(), "FOREST_LP");
	                String jm = saveLandPdf(process, fl.getJmSheetFileKey(), "FOREST_JM");
	                ps.setString(i++, lp != null ? lp : keepSavedName(fl.getLandPlanFileName()));
	                ps.setString(i++, jm != null ? jm : keepSavedName(fl.getJmSheetFileName()));

	                ps.addBatch();
	            }

	            ps.executeBatch();
	            System.out.println("Forest lands inserted: " + process.getForestLands().size());
	        }
	    }
	    
	    private boolean isPrivateLandEmpty(PrivateLand pl) {
	        return isBlank(pl.getDistrict())
	            && isBlank(pl.getVillage())
	            && isBlank(pl.getSurveyNumbers());
	    }
	   
	    private boolean isGovernmentLandEmpty(GovernmentLand gl) {
	        return isBlank(gl.getDistrict())
	            && isBlank(gl.getVillage())
	            && isBlank(gl.getSurveyNo());
	    }
	   
	    private boolean isForestLandEmpty(ForestLand fl) {
	        return isBlank(fl.getDistrict())
	            && isBlank(fl.getVillage());
	    }   
	    private boolean isBlank(String s) {
	        return s == null || s.trim().isEmpty();
	    }



	    // Update method follows similar approach
	    @Override
	    public boolean updateLandAcquisitionProcess(LandAcquisitionProcess process) throws Exception {
	        Connection con = null;
	        boolean flag = false;

	        try {
	            con = dataSource.getConnection();
	            con.setAutoCommit(false);

	            // CONFIRMED via information_schema: same 6 columns as insertMain are varchar(50), not DATE.
            String updateMain =
                "UPDATE land_acquisition_process SET " +
                "project_id=?, " +
                "submission_of_proposal_to_gm=?, " +
                "approval_of_gm=?, " +
                "draft_letter_to_con_for_approval_rp=?, " +
                "date_of_approval_of_construction_rp=?, " +
                "date_of_uploading_of_gazette_notification_rp=?, " +
                "publication_in_gazette_rp=?, " +
                "la_file_type=?, " +
                "updated_date=CURRENT_TIMESTAMP " +
                "WHERE id=?";

	            try (PreparedStatement ps = con.prepareStatement(updateMain)) {
	                ps.setString(1, process.getProjectId());
	                ps.setString(2, convertDate(process.getSubmissionOfProposalToGM()));
	                ps.setString(3, convertDate(process.getApprovalOfGM()));
	                ps.setString(4, convertDate(process.getDraftLetterToConForApprovalRP()));
	                ps.setString(5, convertDate(process.getDateOfApprovalOfConstructionRP()));
	                ps.setString(6, convertDate(process.getDateOfUploadingOfGazetteNotificationRP()));
	                ps.setString(7, convertDate(process.getPublicationInGazetteRP()));
	                ps.setString(8, process.getLaFileType());
	                ps.setLong(9,   process.getId());
	                ps.executeUpdate();
	            }

	            // delete old child records and re-insert
	            deleteChildLands(con, process.getLapId());

	            insertPrivateLands(con, process);
	            insertGovernmentLands(con, process);
	            insertForestLands(con, process);
	            saveDeletedSections(con, process.getLapId(), process.getDeletedSections());

	            con.commit();
	            flag = true;

	        } catch (Exception e) {
	            if (con != null) con.rollback();
	            e.printStackTrace();
	            throw new Exception(e);
	        } finally {
	            if (con != null) con.close();
	        }
	        return flag;
	    }

	    private void deleteChildLands(Connection con, String laId) throws Exception {
	        String deletePrivate = "DELETE FROM private_land WHERE lap_id_fk=?";
	        String deleteGov = "DELETE FROM government_land WHERE lap_id_fk=?";
	        String deleteForest = "DELETE FROM forest_land WHERE lap_id_fk=?";
	        try (PreparedStatement ps1 = con.prepareStatement(deletePrivate);
	             PreparedStatement ps2 = con.prepareStatement(deleteGov);
	             PreparedStatement ps3 = con.prepareStatement(deleteForest)) {
	            ps1.setString(1, laId);
	            ps1.executeUpdate();

	            ps2.setString(1, laId);
	            ps2.executeUpdate();

	            ps3.setString(1, laId);
	            ps3.executeUpdate();
	        }
	    }
	    
	    private void saveDeletedSections(Connection con, String lapId, List<String> sections) throws Exception {
	        String json = new ObjectMapper().writeValueAsString(sections == null ? new ArrayList<String>() : sections);
	        try (PreparedStatement ps = con.prepareStatement(
	                "UPDATE land_acquisition_process SET deleted_sections=? WHERE lap_id=?")) {
	            ps.setString(1, json);
	            ps.setString(2, lapId);
	            ps.executeUpdate();
	        }
	    }

	    @Override
	    public List<LandAcquisitionProcess> getLandAcquisitionList(String project_id, String la_file_type,String searchValue, int start,int length) {
	        List<LandAcquisitionProcess> list = new ArrayList<>();
	        String sql = "SELECT *,(select project_name from project where project_id=land_acquisition_process.project_id) as project_name FROM land_acquisition_process WHERE 1=1";

	        if (project_id != null && !project_id.isEmpty()) sql += " AND project_id = ?";
	        if (la_file_type != null && !la_file_type.isEmpty()) sql += " AND la_file_type = ?";
	        
	        if (searchValue != null && !searchValue.isEmpty()) {
	           sql += " AND ("
     + "CAST(id AS TEXT) LIKE ? OR "
     + "lap_id LIKE ? OR "
     + "project_id LIKE ? OR "
     + "status LIKE ? OR "
     + "TO_CHAR(submission_of_proposal_to_gm,'DD-MM-YYYY') LIKE ? OR "
     + "TO_CHAR(approval_of_gm,'DD-MM-YYYY') LIKE ? OR "
     + "TO_CHAR(draft_letter_to_con_for_approval_rp,'DD-MM-YYYY') LIKE ? OR "
     + "TO_CHAR(date_of_approval_of_construction_rp,'DD-MM-YYYY') LIKE ? OR "
     + "TO_CHAR(date_of_uploading_of_gazette_notification_rp,'DD-MM-YYYY') LIKE ? OR "
     + "TO_CHAR(publication_in_gazette_rp,'DD-MM-YYYY') LIKE ? OR "
     + "TO_CHAR(date_of_proposal_to_dc_for_nomination,'DD-MM-YYYY') LIKE ? OR "
     + "TO_CHAR(date_of_nomination_of_competent_authority,'DD-MM-YYYY') LIKE ? OR "
     + "TO_CHAR(draft_letter_to_con_for_approval_ca,'DD-MM-YYYY') LIKE ? OR "
     + "TO_CHAR(date_of_approval_of_construction_ca,'DD-MM-YYYY') LIKE ? OR "
     + "TO_CHAR(date_of_uploading_of_gazette_notification_ca,'DD-MM-YYYY') LIKE ? OR "
     + "TO_CHAR(publication_in_gazette_ca,'DD-MM-YYYY') LIKE ? OR "
     + "la_file_type LIKE ? OR "
     + "TO_CHAR(created_date,'DD-MM-YYYY') LIKE ? OR "
     + "TO_CHAR(updated_date,'DD-MM-YYYY') LIKE ?"
     + ")";
	        }        

	        try (Connection con = dataSource.getConnection();
	             PreparedStatement ps = con.prepareStatement(sql)) {

	            int idx = 1;
	            if (project_id != null && !project_id.isEmpty()) ps.setString(idx++, project_id);
	            if (la_file_type != null && !la_file_type.isEmpty()) ps.setString(idx++, la_file_type);
	            if (searchValue != null && !searchValue.isEmpty()) {
	                String s = "%" + searchValue + "%";

	                ps.setString(idx++, s); // id
	                ps.setString(idx++, s); // la_id
	                ps.setString(idx++, s); // project_id
	                ps.setString(idx++, s); // status
	                ps.setString(idx++, s); // submission_of_proposal_to_GM
	                ps.setString(idx++, s); // approval_of_GM
	                ps.setString(idx++, s); // draft_letter_to_con_for_approval_rp
	                ps.setString(idx++, s); // date_of_approval_of_construction_rp
	                ps.setString(idx++, s); // date_of_uploading_of_gazette_notification_rp
	                ps.setString(idx++, s); // publication_in_gazette_rp
	                ps.setString(idx++, s); // date_of_proposal_to_DC_for_nomination
	                ps.setString(idx++, s); // date_of_nomination_of_competent_authority
	                ps.setString(idx++, s); // draft_letter_to_con_for_approval_ca
	                ps.setString(idx++, s); // date_of_approval_of_construction_ca
	                ps.setString(idx++, s); // date_of_uploading_of_gazette_notification_ca
	                ps.setString(idx++, s); // publication_in_gazette_ca
	                ps.setString(idx++, s); // la_file_type
	                ps.setString(idx++, s); // created_date
	                ps.setString(idx++, s); // updated_date
	            }           

	            ResultSet rs = ps.executeQuery();
	            while (rs.next()) {

	                LandAcquisitionProcess dto = new LandAcquisitionProcess();

	                dto.setId(rs.getLong("id"));
	                dto.setLapId(rs.getString("lap_id"));

	                // ✅ Correct column names
	                dto.setProjectId(rs.getString("project_id"));
	                dto.setProjectName(rs.getString("project_name"));
	                dto.setStatus(rs.getString("status"));
	                dto.setLaFileType(rs.getString("la_file_type"));

	                // Railway project declaration
	                dto.setSubmissionOfProposalToGM(rs.getString("submission_of_proposal_to_GM"));
	                dto.setApprovalOfGM(rs.getString("approval_of_GM"));
	                dto.setDraftLetterToConForApprovalRP(
	                    rs.getString("draft_letter_to_con_for_approval_rp"));
	                dto.setDateOfApprovalOfConstructionRP(
	                    rs.getString("date_of_approval_of_construction_rp"));
	                dto.setDateOfUploadingOfGazetteNotificationRP(
	                    rs.getString("date_of_uploading_of_gazette_notification_rp"));
	                dto.setPublicationInGazetteRP(
	                    rs.getString("publication_in_gazette_rp"));
	                dto.setModifiedDate(
	                	    rs.getString("updated_date"));

	                // Nomination of competent authority
					/*
					 * dto.setDateOfProposalToDCForNomination(
					 * rs.getString("date_of_proposal_to_DC_for_nomination"));
					 * dto.setDateOfNominationOfCompetentAuthority(
					 * rs.getString("date_of_nomination_of_competent_authority"));
					 * dto.setDraftLetterToConForApprovalCA(
					 * rs.getString("draft_letter_to_con_for_approval_ca"));
					 * dto.setDateOfApprovalOfConstructionCA(
					 * rs.getString("date_of_approval_of_construction_ca"));
					 * dto.setDateOfUploadingOfGazetteNotificationCA(
					 * rs.getString("date_of_uploading_of_gazette_notification_ca"));
					 * dto.setPublicationInGazetteCA( rs.getString("publication_in_gazette_ca"));
					 */
	                String lapId = dto.getLapId();
	                if (lapId != null) {
	                    fetchLandSummary(con, dto, lapId);
	                }
	                list.add(dto);
	            }
	        } catch (Exception e) {
	            e.printStackTrace();
	        }

	        return list;
	    }
	    
	    
	    private void fetchLandSummary(Connection con, LandAcquisitionProcess dto, String lapId) {
	        try {
	            // ✅ Sum area_required, area_acquired, length_required_km, length_acquired
	            // from all 3 tables
	            String sql =
    "SELECT " +
    "  COALESCE(p.area_req, 0) + COALESCE(g.area_req, 0) + COALESCE(f.area_req, 0) AS total_area_required, " +
    "  COALESCE(p.area_acq, 0) + COALESCE(g.area_acq, 0) + COALESCE(f.area_acq, 0) AS total_area_acquired, " +
    "  COALESCE(p.len_req, 0) + COALESCE(g.len_req, 0) + COALESCE(f.len_req, 0) AS total_length_required, " +
    "  COALESCE(p.len_acq, 0) + COALESCE(g.len_acq, 0) + COALESCE(f.len_acq, 0) AS total_length_acquired, " +
    "  CASE WHEN p.cnt > 0 THEN 1 ELSE 0 END AS has_private, " +
    "  CASE WHEN g.cnt > 0 THEN 1 ELSE 0 END AS has_govt, " +
    "  CASE WHEN f.cnt > 0 THEN 1 ELSE 0 END AS has_forest " +
    "FROM " +
    "  (SELECT SUM(area_required) AS area_req, SUM(area_acquired) AS area_acq, " +
    "          SUM(length_required_km) AS len_req, SUM(length_acquired) AS len_acq, COUNT(*) AS cnt " +
    "   FROM private_land WHERE lap_id_fk = ?) p, " +
    "  (SELECT SUM(area_required) AS area_req, SUM(area_acquired) AS area_acq, " +
    "          SUM(length_required_km) AS len_req, SUM(length_acquired) AS len_acq, COUNT(*) AS cnt " +
    "   FROM government_land WHERE lap_id_fk = ?) g, " +
    "  (SELECT SUM(area_required) AS area_req, SUM(area_acquired) AS area_acq, " +
    "          SUM(length_required_km) AS len_req, SUM(length_acquired) AS len_acq, COUNT(*) AS cnt " +
    "   FROM forest_land WHERE lap_id_fk = ?) f";

	            try (PreparedStatement ps = con.prepareStatement(sql)) {
	                ps.setString(1, lapId);
	                ps.setString(2, lapId);
	                ps.setString(3, lapId);

	                ResultSet rs = ps.executeQuery();
	                if (rs.next()) {
	                    dto.setTotalAreaRequired(rs.getDouble("total_area_required"));
	                    dto.setTotalAreaAcquired(rs.getDouble("total_area_acquired"));
	                    dto.setTotalLengthRequired(rs.getDouble("total_length_required"));
	                    dto.setTotalLengthAcquired(rs.getDouble("total_length_acquired"));
	                    dto.setHasPrivate(rs.getInt("has_private") == 1);
	                    dto.setHasGovt(rs.getInt("has_govt") == 1);
	                    dto.setHasForest(rs.getInt("has_forest") == 1);

	                    double areaReq  = rs.getDouble("total_area_required");
	                    double areaAcq  = rs.getDouble("total_area_acquired");
	                    double lenReq   = rs.getDouble("total_length_required");
	                    double lenAcq   = rs.getDouble("total_length_acquired");

	                    dto.setTotalAreaRequired(areaReq);
	                    dto.setTotalAreaAcquired(areaAcq);
	                    dto.setTotalLengthRequired(lenReq);
	                    dto.setTotalLengthAcquired(lenAcq);

	                    // ✅ Check area condition
	                    String areaStatus;
	                    if (areaAcq == 0) {
	                        areaStatus = "Not Started";
	                    } else if (areaAcq >= areaReq) {
	                        areaStatus = "Acquisition Done";
	                    } else {
	                        areaStatus = "In Progress";
	                    }

	                    // ✅ Check length condition
	                    String lengthStatus;
	                    if (lenAcq == 0) {
	                        lengthStatus = "Not Started";
	                    } else if (lenAcq >= lenReq) {
	                        lengthStatus = "Acquisition Done";
	                    } else {
	                        lengthStatus = "In Progress";
	                    }

	                    // ✅ Final status — combine both conditions
	                    // Priority: Not Started > In Progress > Completed
	                    String finalStatus;
	                    if (areaStatus.equals("Not Started") || lengthStatus.equals("Not Started")) {
	                        finalStatus = "Not Started";
	                    } else if (areaStatus.equals("In Progress") || lengthStatus.equals("In Progress")) {
	                        finalStatus = "In Progress";
	                    } else {
	                        finalStatus = "Acquisition Done";
	                    }

	                    dto.setAcquisitionStatus(finalStatus);
	                }
	            }
	        } catch (Exception e) {
	            e.printStackTrace();
	        }
	    }

	    @Override
	    public long getLandAcquisitionCount(String project_id, String la_file_type,String searchValue) {

	        long count = 0;

	        String sql = "SELECT COUNT(*) FROM land_acquisition_process WHERE 1=1";

	        if (project_id != null && !project_id.isEmpty()) {
	            sql += " AND project_id = ?";
	        }
	        if (la_file_type != null && !la_file_type.isEmpty()) {
	            sql += " AND la_file_type = ?";
	        }
	        if (searchValue != null && !searchValue.isEmpty()) {
	            sql += " AND ("
     + "CAST(id AS TEXT) LIKE ? OR "
     + "la_id LIKE ? OR "
     + "project_id LIKE ? OR "
     + "status LIKE ? OR "
     + "TO_CHAR(submission_of_proposal_to_gm, 'DD-MM-YYYY') LIKE ? OR "
     + "TO_CHAR(approval_of_gm, 'DD-MM-YYYY') LIKE ? OR "
     + "TO_CHAR(draft_letter_to_con_for_approval_rp, 'DD-MM-YYYY') LIKE ? OR "
     + "TO_CHAR(date_of_approval_of_construction_rp, 'DD-MM-YYYY') LIKE ? OR "
     + "TO_CHAR(date_of_uploading_of_gazette_notification_rp, 'DD-MM-YYYY') LIKE ? OR "
     + "TO_CHAR(publication_in_gazette_rp, 'DD-MM-YYYY') LIKE ? OR "
     + "TO_CHAR(date_of_proposal_to_dc_for_nomination, 'DD-MM-YYYY') LIKE ? OR "
     + "TO_CHAR(date_of_nomination_of_competent_authority, 'DD-MM-YYYY') LIKE ? OR "
     + "TO_CHAR(draft_letter_to_con_for_approval_ca, 'DD-MM-YYYY') LIKE ? OR "
     + "TO_CHAR(date_of_approval_of_construction_ca, 'DD-MM-YYYY') LIKE ? OR "
     + "TO_CHAR(date_of_uploading_of_gazette_notification_ca, 'DD-MM-YYYY') LIKE ? OR "
     + "TO_CHAR(publication_in_gazette_ca, 'DD-MM-YYYY') LIKE ? OR "
     + "la_file_type LIKE ? OR "
     + "TO_CHAR(created_date, 'DD-MM-YYYY') LIKE ? OR "
     + "TO_CHAR(updated_date, 'DD-MM-YYYY') LIKE ?"
     + ")";
	        }       

	        try (Connection con = dataSource.getConnection();
	             PreparedStatement ps = con.prepareStatement(sql)) {

	            int idx = 1;

	            if (project_id != null && !project_id.isEmpty()) {
	                ps.setString(idx++, project_id);
	            }
	            if (la_file_type != null && !la_file_type.isEmpty()) {
	                ps.setString(idx++, la_file_type);
	            }
	            if (searchValue != null && !searchValue.isEmpty()) {
	                String s = "%" + searchValue + "%";

	                ps.setString(idx++, s); // id
	                ps.setString(idx++, s); // la_id
	                ps.setString(idx++, s); // project_id
	                ps.setString(idx++, s); // status
	                ps.setString(idx++, s); // submission_of_proposal_to_GM
	                ps.setString(idx++, s); // approval_of_GM
	                ps.setString(idx++, s); // draft_letter_to_con_for_approval_rp
	                ps.setString(idx++, s); // date_of_approval_of_construction_rp
	                ps.setString(idx++, s); // date_of_uploading_of_gazette_notification_rp
	                ps.setString(idx++, s); // publication_in_gazette_rp
	                ps.setString(idx++, s); // date_of_proposal_to_DC_for_nomination
	                ps.setString(idx++, s); // date_of_nomination_of_competent_authority
	                ps.setString(idx++, s); // draft_letter_to_con_for_approval_ca
	                ps.setString(idx++, s); // date_of_approval_of_construction_ca
	                ps.setString(idx++, s); // date_of_uploading_of_gazette_notification_ca
	                ps.setString(idx++, s); // publication_in_gazette_ca
	                ps.setString(idx++, s); // la_file_type
	                ps.setString(idx++, s); // created_date
	                ps.setString(idx++, s); // updated_date
	            }         

	            ResultSet rs = ps.executeQuery();
	            if (rs.next()) {
	                count = rs.getLong(1);
	            }

	        } catch (Exception e) {
	            e.printStackTrace();
	        }

	        return count;
	    }
	    public boolean isProjectAlreadyExists(String projectId) {
	        String sql = "SELECT COUNT(*) FROM land_acquisition_process WHERE project_id = ?";
	        try (Connection con = dataSource.getConnection();
	             PreparedStatement ps = con.prepareStatement(sql)) {

	            ps.setString(1, projectId);
	            ResultSet rs = ps.executeQuery();
	            if (rs.next()) {
	                return rs.getInt(1) > 0;
	            }
	        } catch (Exception e) {
	            e.printStackTrace();
	        }
	        return false;
	    }
	    
	    private String capitalizeFirst(String s) {
	        if (s == null || s.trim().isEmpty()) return s;
	        s = s.trim().toLowerCase();
	        // ✅ Special case
	        if (s.equals("in progress")) return "In progress";
	        return Character.toUpperCase(s.charAt(0)) + s.substring(1);
	    }
	    
	 //---------------------LAP---------------------
	    
	    @Override
	    public LandAcquisitionProcess getLandAcquisitionById(Long id) throws Exception {

	        LandAcquisitionProcess result = null;

	        String sql = "SELECT * FROM land_acquisition_process WHERE id = ?";

	        try (Connection con = dataSource.getConnection();
	             PreparedStatement ps = con.prepareStatement(sql)) {

	            ps.setLong(1, id);
	            ResultSet rs = ps.executeQuery();

	            if (rs.next()) {
	                result = new LandAcquisitionProcess();

	                result.setId(rs.getLong("id"));
	                result.setLapId(rs.getString("lap_id"));
	                result.setProjectId(rs.getString("project_id"));
	                result.setStatus(rs.getString("status"));
	                result.setSubmissionOfProposalToGM(rs.getString("submission_of_proposal_to_GM"));
	                result.setApprovalOfGM(rs.getString("approval_of_GM"));
	                result.setDraftLetterToConForApprovalRP(rs.getString("draft_letter_to_con_for_approval_rp"));
	                result.setDateOfApprovalOfConstructionRP(rs.getString("date_of_approval_of_construction_rp"));
	                result.setDateOfUploadingOfGazetteNotificationRP(rs.getString("date_of_uploading_of_gazette_notification_rp"));
	                result.setPublicationInGazetteRP(rs.getString("publication_in_gazette_rp"));
	                result.setLaFileType(rs.getString("la_file_type"));
	                
	                String ds = rs.getString("deleted_sections");
	                if (ds != null && !ds.isBlank()) {
	                    result.setDeletedSections(Arrays.asList(new ObjectMapper().readValue(ds, String[].class)));
	                }

	                String lapId = result.getLapId();

	                // ── PRIVATE LAND ──────────────────────────────────────
	                List<PrivateLand> privateList = new ArrayList<>();
	                String sqlPrivate = "SELECT * FROM private_land WHERE lap_id_fk = ?";
	                try (PreparedStatement ps2 = con.prepareStatement(sqlPrivate)) {
	                    ps2.setString(1, lapId);
	                    ResultSet rs2 = ps2.executeQuery();
	                    while (rs2.next()) {
	                        PrivateLand pl = new PrivateLand();
	                        pl.setSection(rs2.getString("section"));
	                        pl.setSectionLengthKm(rs2.getFloat("section_length_km"));
	                        pl.setSectionTdc(rs2.getString("section_tdc"));
	                        pl.setStationStart(rs2.getString("station_start"));
	                        pl.setStationEnd(rs2.getString("station_end"));
	                        pl.setState(rs2.getString("state"));
	                        pl.setSubDivision(rs2.getString("sub_division"));
	                        pl.setDistrict(rs2.getString("district"));
	                        pl.setTaluka(rs2.getString("taluka"));
	                        pl.setVillage(rs2.getString("village"));
	                        pl.setCollector(rs2.getString("collector"));
	                        pl.setAreaRequired(rs2.getString("area_required"));
	                        pl.setAreaAcquired(rs2.getFloat("area_acquired"));
	                        pl.setLengthRequiredKm(rs2.getFloat("length_required_km"));
	                        pl.setLengthAcquired(rs2.getFloat("length_acquired"));
	                        pl.setChainageFrom(rs2.getString("chainage_from"));
	                        pl.setChainageTo(rs2.getString("chainage_to"));
	                        pl.setSurveyNumbers(rs2.getString("survey_numbers"));
	                        pl.setProposalSubmissionLength(rs2.getString("proposal_submission_length"));
	                        pl.setProposalSubmissionArea(rs2.getString("proposal_submission_area"));
	                        pl.setCalaName(rs2.getString("CALA_Name"));
	                        pl.setCalaDesignation(rs2.getString("CALA_Designation"));
	                        pl.setCalaAppointmentDate(rs2.getString("CALA_Appointment_Date"));
	                        pl.setIssuance20a(rs2.getString("issuance_20a"));
	                        pl.setStatus20a(rs2.getString("status_20a")); 
	                        pl.setRemarks20a(rs2.getString("remarks_20a"));
	                        pl.setIssuance20b(rs2.getString("issuance_20b"));
	                        pl.setStatus20b(rs2.getString("status_20b")); 
	                        pl.setRemarks20b(rs2.getString("remarks_20b"));
	                        pl.setIssuance20c(rs2.getString("issuance_20c"));
	                        pl.setStatus20c(rs2.getString("status_20c")); 
	                        pl.setRemarks20c(rs2.getString("remarks_20c"));
	                        pl.setIssuance20d(rs2.getString("issuance_20d"));
	                        pl.setStatus20d(rs2.getString("status_20d")); 
	                        pl.setRemarks20d(rs2.getString("remarks_20d"));
	                        pl.setIssuance20e(rs2.getString("issuance_20e"));
	                        pl.setStatus20e(rs2.getString("status_20e")); 
	                        pl.setRemarks20e(rs2.getString("remarks_20e"));
	                        pl.setIssuance20f(rs2.getString("issuance_20f"));
	                        pl.setStatus20f(rs2.getString("status_20f")); 
	                        pl.setRemarks20f(rs2.getString("remarks_20f"));
	                        pl.setIssuance20h(rs2.getString("issuance_20h"));
	                        pl.setStatus20h(rs2.getString("status_20h")); 
	                        pl.setRemarks20h(rs2.getString("remarks_20h"));
	                        pl.setFinalHandoverDate(capitalizeFirst(rs2.getString("final_handover_date")));
	                        pl.setStatusFinalHandover(rs2.getString("status_final_handover"));
	                        pl.setRemarksFinalHandover(rs2.getString("remarks_final_handover"));
	                        pl.setGrievanceSurveyNos(rs2.getString("grievance_survey_nos"));
	                        pl.setPrivateActType(rs2.getString("private_act_type"));

	                        pl.setStage11Date(rs2.getString("stage_11_date"));
	                        pl.setStage11Status(rs2.getString("stage_11_status"));
	                        pl.setStage11Remarks(rs2.getString("stage_11_remarks"));

	                        pl.setStage15Date(rs2.getString("stage_15_date"));
	                        pl.setStage15Status(rs2.getString("stage_15_status"));
	                        pl.setStage15Remarks(rs2.getString("stage_15_remarks"));

	                        pl.setStage19Date(rs2.getString("stage_19_date"));
	                        pl.setStage19Status(rs2.getString("stage_19_status"));
	                        pl.setStage19Remarks(rs2.getString("stage_19_remarks"));

	                        pl.setStage21Date(rs2.getString("stage_21_date"));
	                        pl.setStage21Status(rs2.getString("stage_21_status"));
	                        pl.setStage21Remarks(rs2.getString("stage_21_remarks"));

	                        pl.setStage23Date(rs2.getString("stage_23_date"));
	                        pl.setStage23Status(rs2.getString("stage_23_status"));
	                        pl.setStage23Remarks(rs2.getString("stage_23_remarks"));

	                        pl.setStage25Date(rs2.getString("stage_25_date"));
	                        pl.setStage25Status(rs2.getString("stage_25_status"));
	                        pl.setStage25Remarks(rs2.getString("stage_25_remarks"));
	                        
	                        pl.setLandPlanFileName(rs2.getString("land_plan_file_name"));
	                        pl.setJmSheetFileName(rs2.getString("jm_sheet_file_name"));
	                        privateList.add(pl);
	                    }
	                }
	                result.setPrivateLands(privateList);

	                // ── GOVERNMENT LAND ───────────────────────────────────
	                List<GovernmentLand> govList = new ArrayList<>();
	                String sqlGov = "SELECT * FROM government_land WHERE lap_id_fk = ?";
	                try (PreparedStatement ps3 = con.prepareStatement(sqlGov)) {
	                    ps3.setString(1, lapId);
	                    ResultSet rs3 = ps3.executeQuery();
	                    while (rs3.next()) {
	                        GovernmentLand gl = new GovernmentLand();
	                        gl.setSection(rs3.getString("section"));
	                        gl.setSectionTdc(rs3.getString("section_tdc"));
	                        gl.setSectionLengthKm(rs3.getFloat("section_length_km"));
	                        gl.setStationStart(rs3.getString("station_start"));
	                        gl.setStationEnd(rs3.getString("station_end"));
	                        gl.setState(rs3.getString("state"));
	                        gl.setSubDivision(rs3.getString("sub_division"));
	                        gl.setDistrict(rs3.getString("district"));
	                        gl.setTaluka(rs3.getString("taluka"));
	                        gl.setVillage(rs3.getString("village"));
	                        gl.setCollector(rs3.getString("collector"));
	                        gl.setAreaRequired(rs3.getString("area_required"));
	                        gl.setAreaAcquired(rs3.getFloat("area_acquired"));
	                        gl.setLengthRequiredKm(rs3.getFloat("length_required_km"));
	                        gl.setLengthAcquired(rs3.getFloat("length_acquired"));
	                        gl.setChainageFrom(rs3.getString("chainage_from"));
	                        gl.setChainageTo(rs3.getString("chainage_to"));
	                        gl.setSurveyNumbers(rs3.getString("survey_numbers"));
	                        gl.setProposalSubmissionLength(rs3.getString("proposal_submission_length"));
	                        gl.setProposalSubmissionArea(rs3.getString("proposal_submission_area"));
	                        gl.setCalaName(rs3.getString("CALA_Name"));
	                        gl.setCalaDesignation(rs3.getString("CALA_Designation"));
	                        gl.setCalaAppointmentDate(rs3.getString("CALA_Appointment_Date"));
	                        gl.setProposalSubmission(rs3.getString("proposal_submission"));
	                        gl.setLetterOfPayment(rs3.getString("letter_of_payment"));
	                        gl.setAmountDemanded(rs3.getDouble("amount_demanded"));
	                        gl.setNoc(rs3.getString("noc"));
	                        gl.setValuationDate(rs3.getString("valuation_date"));
	                        gl.setPayment(rs3.getDouble("payment"));
	                        gl.setPaymentDate(rs3.getString("payment_date"));
	                        gl.setLandTransfer(rs3.getString("land_transfer"));
	                        gl.setLandPlanFileName(rs3.getString("land_plan_file_name"));
	                        gl.setJmSheetFileName(rs3.getString("jm_sheet_file_name"));
	                        govList.add(gl);
	                    }
	                }
	                result.setGovernmentLands(govList);

	                // ── FOREST LAND ───────────────────────────────────────
	                List<ForestLand> forestList = new ArrayList<>();
	                String sqlForest = "SELECT * FROM forest_land WHERE lap_id_fk = ?";
	                try (PreparedStatement ps4 = con.prepareStatement(sqlForest)) {
	                    ps4.setString(1, lapId);
	                    ResultSet rs4 = ps4.executeQuery();
	                    while (rs4.next()) {
	                        ForestLand fl = new ForestLand();
	                        fl.setSection(rs4.getString("section"));
	                        fl.setSectionTdc(rs4.getString("section_tdc"));
	                        fl.setSectionLengthKm(rs4.getDouble("section_length_km"));
	                        fl.setStationStart(rs4.getString("station_start"));
	                        fl.setStationEnd(rs4.getString("station_end"));
	                        fl.setState(rs4.getString("state"));
	                        fl.setSubDivision(rs4.getString("sub_division"));
	                        fl.setDistrict(rs4.getString("district"));
	                        fl.setTaluka(rs4.getString("taluka"));
	                        fl.setVillage(rs4.getString("village"));
	                        fl.setCollector(rs4.getString("collector"));
	                        fl.setAreaRequired(rs4.getString("area_required"));
	                        fl.setAreaAcquired(rs4.getFloat("area_acquired"));
	                        fl.setLengthRequiredKm(rs4.getFloat("length_required_km"));
	                        fl.setLengthAcquired(rs4.getFloat("length_acquired"));
	                        fl.setChainageFrom(rs4.getString("chainage_from"));
	                        fl.setChainageTo(rs4.getString("chainage_to"));
	                        fl.setProposalSubmissionLength(rs4.getString("proposal_submission_length"));
	                        fl.setProposalSubmissionArea(rs4.getString("proposal_submission_area"));
	                        fl.setSurveyNumbers(rs4.getString("Survey_Numbers"));
	                        fl.setSubmissionOfProposal(rs4.getString("submission_of_proposal"));
	                        fl.setPhysicalVerification(rs4.getString("physical_verification"));
	                        fl.setFirstStageClearance(rs4.getString("first_stage_clearance"));
	                        fl.setValuation(rs4.getDouble("valuation"));
	                        fl.setPayment(rs4.getDouble("payment"));
	                        fl.setPaymentDate(rs4.getString("payment_date"));
	                        fl.setPossession(rs4.getString("possession"));
	                        fl.setCalaName(rs4.getString("CALA_Name"));
	                        fl.setCalaDesignation(rs4.getString("CALA_Designation"));
	                        fl.setCalaAppointmentDate(rs4.getString("CALA_Appointment_Date"));
	                        fl.setLandPlanFileName(rs4.getString("land_plan_file_name"));
	                        fl.setJmSheetFileName(rs4.getString("jm_sheet_file_name"));
	                        forestList.add(fl);
	                    }
	                }
	                result.setForestLands(forestList);
	            }

	        } catch (Exception e) {
	            e.printStackTrace();
	            throw e;
	        }

	        return result;
	    }
	    
	    @Override
	    public List<Map<String, Object>> getBlockSectionsByProject(String projectId) throws Exception {
	        List<Map<String, Object>> list = new ArrayList<>();
	        try {
	            String qry = "select section, from_chainage, to_chainage "
	                    + "from block_section "
	                    + "where project_id_fk = ? "
	                    + "order by from_chainage";

	            list = jdbcTemplate.queryForList(qry, projectId);

	        } catch (Exception e) {
	            e.printStackTrace();
	            throw new Exception(e);
	        }
	        return list;
	    }
	    
	    @Value("${land.process.files.path:${user.home}/git/swrpmis/Storage/LandProcess}")
	    private String landProcessFilesPath;

	    /** Saves the PDF uploaded under fileKey; returns the stored file name, or null if none was uploaded. */
	    private String saveLandPdf(LandAcquisitionProcess process, String fileKey, String tag) throws Exception {
	        if (!StringUtils.hasText(fileKey) || process.getUploadFiles() == null) return null;
	        MultipartFile file = process.getUploadFiles().get(fileKey);
	        if (file == null || file.isEmpty()) return null;

	        String original = file.getOriginalFilename() == null ? "file.pdf" : file.getOriginalFilename();
	        if (!original.toLowerCase().endsWith(".pdf"))
	            throw new IllegalArgumentException("Only PDF files are allowed: " + original);

	        try (InputStream in = file.getInputStream()) {            // make sure it really is a PDF
	            byte[] head = in.readNBytes(5);
	            if (head.length < 5 || !"%PDF-".equals(new String(head, StandardCharsets.US_ASCII)))
	                throw new IllegalArgumentException("Not a valid PDF file: " + original);
	        }

	        String safe = original.replaceAll("[^A-Za-z0-9._-]", "_");
	        if (safe.length() > 100) safe = safe.substring(safe.length() - 100);
	        String stored = process.getLapId() + "_" + tag + "_"
	                + UUID.randomUUID().toString().substring(0, 8) + "_" + safe;

	        Path dir = Paths.get(landProcessFilesPath);
	        Files.createDirectories(dir);
	        try (InputStream in = file.getInputStream()) {
	            Files.copy(in, dir.resolve(stored), StandardCopyOption.REPLACE_EXISTING);
	        }
	        return stored;
	    }

	    /** Keeps a previously saved file name sent back by the form; empty or suspicious names become null. */
	    private String keepSavedName(String name) {
	        if (!StringUtils.hasText(name)) return null;
	        if (name.contains("/") || name.contains("\\") || name.contains("..")) return null;
	        return name;
	    }
}