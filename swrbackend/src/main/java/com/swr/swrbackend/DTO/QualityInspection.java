package com.swr.swrbackend.DTO;

import java.time.LocalDate;
import java.time.LocalDateTime;

import org.springframework.web.multipart.MultipartFile;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class QualityInspection {

    private String inspection_id;
    private String inspection_no;
    private String project_id_fk;
    private String section_id_fk;
    private String contract_id_fk;
    private String structure_type_fk;
    private String structure_id_fk;
    private String structure_name;

    private String item_id_fk;
    private String item_code;
    private String category_id_fk;
    private String sub_category_id_fk;
    private String type_id_fk;

    
    private String location;

    private String inspected_by_fk;
    private String lot_no, is_correction_required,comments;

    private LocalDateTime inspection_date_time;
    
    private String ncr_compliance;
    
    private LocalDate ncr_date;

    private String corrective_action_reqd;

    private LocalDate action_target_date;

    private String corrective_action_taken;

    private LocalDate compliance_date;

    private String inspection_closed_by,contractor_submitted_by_fk;
    
    private String inspection_step,submitted_via;

    private LocalDate inspection_closed_on;
    private String inspection_status;
    private String item_name;
    
    private LocalDate[] re_inspected_ons;
    private String[]  parameter_ids,parameter_names, quality_ncr_ids, results, pass_fails, is_ncr_requireds, attachment_ids, revised_results, revised_pass_fails;
    private String[] ncr_requested_parameters, failed_parameters ,parameter_category_ids,parameter_sub_category_ids;
// parameters, acceptance_criteria, uom, freequency,
    private MultipartFile[] upload_files;
    private String[] upload_file_file_names;
    private String[] upload_file_file_paths;

    private MultipartFile final_attachment;
    private String attachment_file_path;
    private String attachment_file_name;

}