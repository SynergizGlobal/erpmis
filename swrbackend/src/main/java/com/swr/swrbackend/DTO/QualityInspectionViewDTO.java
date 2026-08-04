package com.swr.swrbackend.DTO;

import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class QualityInspectionViewDTO {
 
    // ── Header fields (Quality_inspection table) ──────────────────
    private String inspection_id;
    private String inspection_no;
 
    // Dropdowns — id + name for display
    private String project_id_fk;
    private String project_name;
 
    private String section_id_fk;
    private String section_name;
 
    private String contract_id_fk;
    private String contract_name;
    private String contract_short_name;
 
    private String structure_type_fk;
 
    private String structure;           // structure value stored directly
    private String structure_id_fk;
    
    private String item_id_fk;
    private String item_name;
    private String item_code;
 
    private String category_id_fk;
    private String category;
 
    private String sub_category_id_fk;
    private String sub_category;
 
    private String type_id_fk;
    private String inspection_type;
 
    private String location;
 
    private String inspected_by_fk;
    private String inspected_by_name;   // joined from user table
 
    private String lot_no;
    private String inspection_date_time;
    private String inspection_status;
 
    // ── Corrective Action fields ──────────────────────────────────
    private String is_correction_required;
    private String corrective_action_reqd;
    private String action_target_date;
    private String corrective_action_taken;
    private String compliance_date;
    private String inspection_closed_by;
    private String inspection_closed_on;
    private String closed_on;
    private String ncr_compliance;
    private String contractor_submitted_by_fk;
    private String inspection_step;
    private String ncr_date;
 
    // ── Attachment (header level) ─────────────────────────────────
    private String attachment_file_name;
    private String attachment_file_path;
    private String comments;
 
    // ── Table rows (Quality_ncr_master) ───────────────────────────
    private List<NcrRowDTO> ncrRows;
 
    // ─────────────────────────────────────────────────────────────
    // INNER CLASS — one row in the inspection table
    // Maps Quality_ncr_master + Inspection_test_parameters
    // ─────────────────────────────────────────────────────────────
    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class NcrRowDTO {
 
        private String quality_ncr_id;
        private String parameter_id;
 
        // Auto-filled from Inspection_test_parameters
        private String test_description;      // Parameters column
        private String acceptance_criteria;   // Acceptance Criteria column
        private String unit_of_measure;       // UOM column
        private String frequency;             // Frequency column
 
        // User-filled fields
        private String result;
        private String pass_fail;
        private String is_ncr_required;
        private String re_inspected_on;
        private String revised_result;
        private String revised_pass_fail;
 
        // Row-level attachment
        private String attachment_id;
        private String file_name;
        private String file_path;
        
        
        private Integer category_id;
        private String category;
        private Integer sub_category_id;
        private String sub_category;
    }
}