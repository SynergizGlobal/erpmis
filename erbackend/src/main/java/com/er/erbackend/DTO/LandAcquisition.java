package com.er.erbackend.DTO;

import java.lang.reflect.Field;
import java.util.List;

import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Data
@NoArgsConstructor
@Setter
public class LandAcquisition {

	private String work_id, la_id,work_code, project_id,project_id_fk,project_name,work_id_fk,work_name,work_short_name,survey_number, la_sub_category_fk,la_sub_category,la_category,village_id,status, status_of, type_of_land, sub_category_of_land, section, district, sub_division, village, taluka, dy_slr, sdo, collector, proposal_submission_date_to_collector, area_of_plot, jm_fee_amount, chainage_from, chainage_to, jm_fee_letter_received_date, jm_fee_paid_date, 
	jm_start_date, jm_completion_date,is_there_issue,category_id,category_fk, jm_sheet_date_to_sdo, jm_remarks, jm_approval, issues,attachment,category,issue_description,issue_priority_id,issue_category_id,hod_user_id_fk
	,jm_fee_amount_units,value,unit,la_file_type,la_land_status,executive_user_id_fk,modified_by,modified_date,created_by_user_id_fk,user_id,user_name,designation,
	width_to_be_acquired,width_acquired,row_width
	,land_category,
	//gov
	id, la_id_fk, area_to_be_acquired, proposal_submission, proposal_submission_status_fk, valuation_date, letter_for_payment, amount_demanded, lfp_status_fk, approval_for_payment, payment_date, amount_paid, payment_status_fk, possession_date, possession_status_fk, special_feature,
    area_acquired, remarks,gov_remarks,amount_demanded_units,amount_paid_units,user_type_fk,user_role_code,balance_area,
    
   // government New
    ProposalSubmission_date, NOC_date, valuation_date_govt, valuation_amount_govt, Payment_Approval_date
    ,Payment_date_govt
    ,Amount_Paid_govt
    ,Transfer_date,
    
    //private
    name_of_the_owner,private_area_to_be_acquired,private_area_acquired, basic_rate,private_attachment_no, attachment_no,  agriculture_tree_rate,  forest_tree_rate, consent_from_owner, legal_search_report, date_of_registration, date_of_possession, 
    private_possession_status_fk, private_special_feature, hundred_percent_Solatium, extra_25_percent, total_rate_divide_m2, land_compensation, agriculture_tree_compensation, forest_tree_compensation, structure_compensation, borewell_compensation, total_compensation,
    forest_tree_survey, forest_tree_valuation, forest_tree_valuation_status_fk, horticulture_tree_survey, horticulture_tree_valuation, structure_survey,private_remarks,
    structure_valuation, borewell_survey, borewell_valuation, horticulture_tree_valuation_status_fk, structure_valuation_status_fk, borewell_valuation_status_fk, 
    rfp_to_adtp_status_fk, date_of_rfp_to_adtp, date_of_rate_fixation_of_land, sdo_demand_for_payment, date_of_approval_for_payment, payment_amount, private_payment_date
    ,payment_amount_units,basic_rate_units,agriculture_tree_rate_units,forest_tree_rate_units,
    
    //private new
    proposal_submission_private
    ,date_of_possession_private
    ,final_handover_date_private
    
 // 20A-20H
    ,stage_20a_date
    ,stage_20a_status
    ,stage_20a_remarks
    ,stage_20b_date
    ,stage_20b_status
    ,stage_20b_remarks
    ,stage_20c_date
    ,stage_20c_status
    ,stage_20c_remarks
    ,stage_20d_date
    ,stage_20d_status
    ,stage_20d_remarks
    ,stage_20e_date
    ,stage_20e_status
    ,stage_20e_remarks
    ,stage_20f_date
    ,stage_20f_status
    ,stage_20f_remarks
    ,stage_20h_date
    ,stage_20h_status
    ,stage_20h_remarks
    
    ,private_act_type

    // RFCTLARR Act, 2013 stages
    ,stage_11_date
    ,stage_11_status
    ,stage_11_remarks
    ,stage_15_date
    ,stage_15_status
    ,stage_15_remarks
    ,stage_19_date
    ,stage_19_status
    ,stage_19_remarks
    ,stage_21_date
    ,stage_21_status
    ,stage_21_remarks
    ,stage_23_date
    ,stage_23_status
    ,stage_23_remarks
    ,stage_25_date
    ,stage_25_status
    ,stage_25_remarks

    // JM new
    ,JMFL_valuation_date
    ,JMFee_valuation_date
    ,JMS_valuation_date
    ,JMC_valuation_date
    ,JMCA_valuation_date

    // Valuation new
    ,SS_valuation_date
    ,SV_Structure_Valuation_date
    ,BSvaluation_date
    ,BVvaluation_date
    ,RFP_to_ADTP_date
    ,DT_valuation_date
    ,DAP_valuation_date
    ,valuation_remarks
    ,valuation_issues

    // Compensation new
    ,unit_land_rate
    ,structures_compensation
    ,land_interest
    ,interest
    ,multiplier
    ,combined_compensation
    ,solatium
    ,compensation_remarks
    ,co_valuation_date
    ,lg_valuation_date
    ,rt_valuation_date
    ,total_trees_compensation
    ,total_unit_rate_of_trees

    //forest new
    ,proposal_submission_date, STD_date , Stc_date, STN_date , STR_date, TR_date, ROB_date, RO_date, CFO_valuation_date, valuation_amount_forest, verification_date , demanded_amount_forest,Clearance_date,Payment_date_forest,payment_amount_forest, Possession_date_forest
    
    //forest
    ,forest_area_to_be_acquired,forest_area_acquired, forest_online_submission, forest_submission_date_to_dycfo,la_land_status_fk,  forest_submission_date_to_ccf_thane, forest_submission_date_to_nodal_officer, forest_submission_date_to_revenue_secretary_mantralaya, forest_submission_date_to_regional_office_nagpur, forest_date_of_approval_by_regional_office_nagpur, 
    forest_valuation_by_dycfo, forest_demanded_amount, forest_payment_amount,forest_survey_number,forest_remarks,
    forest_approval_for_payment, forest_payment_date, forest_possession_date, forest_possession_status_fk, forest_payment_status_fk, forest_special_feature, forest_attachment_No,
    demanded_amount_units_forest,payment_amount_units_forest, payment_approval

    //railway
    ,railway_area_to_be_acquired,railway_remarks,  railway_online_submission,railway_area_acquired,  railway_submission_date_to_DyCFO,  railway_submission_date_to_CCF_Thane, railway_submission_date_to_nodal_officer_CCF_Nagpur, 
    railway_submission_date_to_revenue_secretary_mantralaya, railway_submission_date_to_regional_office_nagpur,  railway_date_of_approval_by_Rregional_Office_agpur,  railway_valuation_by_DyCFO, railway_demanded_amount, railway_approval_for_payment, railway_payment_date, railway_payment_amount, railway_payment_status, railway_possession_date,  railway_possession_status, railway_special_feature, railway_attachment_no
    ,demanded_amount_units,payment_amount_units_railway,private_land_process,date_of_submission_of_draft_notification_to_CALA_20ff,balance,planned_date_of_possession,issue_id,searchStr,
    
    length,
    date_of_mutation,
    final_handover_date,
    
    remarks_20a,
    remarks_20e,
    remarks_20f,
    publication_in_gazette_20b,
    remarks_20b,
    publication_in_gazette_20c,
    remarks_20c,
    publication_in_gazette_20d,
    remarks_20d,
    publication_in_gazette_20h,
    remarks_20h,
    final_handover
    ,sub_category
    ,length_to_be_acquired
    ,length_acquired
    ;
	
	private String la_category_fk;
	
	@com.fasterxml.jackson.annotation.JsonProperty("Structure_Valuation_Status")
	private String Structure_Valuation_Status;

	@com.fasterxml.jackson.annotation.JsonProperty("Borewell_Valuation_Status")
	private String Borewell_Valuation_Status;
	
	@com.fasterxml.jackson.annotation.JsonProperty("CALA_Demand_For_Payment_date")
	private String CALA_Demand_For_Payment_date;

	//private indian Act
	private String submission_of_proposal_to_GM,la_file_id, requried_area,approval_of_GM, draft_letter_to_con_for_approval_rp, date_of_approval_of_construction_rp, date_of_uploading_of_gazette_notification_rp, publication_in_gazette_rp, date_of_proposal_to_DC_for_nomination, date_of_nomination_of_competenta_authority, draft_letter_to_con_for_approval_ca, date_of_approval_of_construction_ca, date_of_uploading_of_gazette_notification_ca, publication_in_gazette_ca, date_of_submission_of_draft_notification_to_CALA, approval_of_CALA_20a, draft_letter_to_con_for_approval_20a, date_of_approval_of_construction_20a, date_of_uploading_of_gazette_notification_20a, publication_in_gazette_20a, publication_in_2_local_news_papers_20a, pasting_of_notification_in_villages_20a, receipt_of_grievances, disposal_of_grievances, date_of_submission_of_draft_notification_to_CALA_20e, approval_of_CALA_20e, draft_letter_to_con_for_approval_20e, date_of_approval_of_construction_20e, date_of_uploading_of_gazette_notification_20e, publication_in_gazette_20e, publication_of_notice_in_2_local_news_papers_20e, date_of_submission_of_draft_notification_to_CALA_20f, approval_of_CALA_20f, draft_letter_to_con_for_approval_20f, date_of_approval_of_construction_20f, date_of_uploading_of_gazette_notification_20f, 
	publication_in_gazette_20f, publication_of_notice_in_2_local_news_papers_20f,la_file_type_fk, name,private_ira_collector,mail_body_header,latitude,longitude,contract_id_fk;
	private MultipartFile laUploadFile;
	private MultipartFile [] laFiles;
	private List<LandAcquisition> laFilesList,report1List,report2List;
	private List<LandAcquisition> privateIRAList;
	private List<LandAcquisition> privateLVList;
	private List<LandAcquisition> privateLAList;
	private List<LandAcquisition> railwayList;
	private List<LandAcquisition> forestList;
	private List<LandAcquisition> govList;
	private String[] laFileNames,laDocumentFileNames,laDocumentNames,la_file_typess;
	
	private Double agriculture_tree_nos,forest_tree_nos;
	
	//types of trees
	// Trees (arrays — multiple rows)
	private String[] tree_type;
	private String[] tree_survey_date;
	private String[] tree_valuation_date;
	private String[] no_of_trees;
	private String[] tree_valuation_status;
	private String[] trees_compensation;
	private String[] unit_rate_of_trees;
	
	

	public static class TreeRow {
	    private String la_id;
	    private String project_id_fk;
	    private String survey_number;	    
	    private String project_name;
	    
	    private String tree_type;
	    private String tree_survey;
	    private String tree_valuation;
	    private String no_of_trees;
	    private String tree_valuation_status;
	    private String unit_rate_of_trees;
	    private String trees_compensation;
		
	    public String getLa_id() { return la_id; }
	    public void setLa_id(String la_id) { this.la_id = la_id; }

	    public String getProject_id_fk() { return project_id_fk; }
	    public void setProject_id_fk(String project_id_fk) { this.project_id_fk = project_id_fk; }
	    
	    public String getProject_name() {return project_name; }
	    public void setProject_name(String project_name) { this.project_name = project_name;}

	    public String getSurvey_number() { return survey_number; }
	    public void setSurvey_number(String survey_number) { this.survey_number = survey_number; }


	    public String getTree_type() { return tree_type; }
	    public void setTree_type(String tree_type) { this.tree_type = tree_type; }

	    public String getTree_survey() { return tree_survey; }
	    public void setTree_survey(String tree_survey) { this.tree_survey = tree_survey; }

	    public String getTree_valuation() { return tree_valuation; }
	    public void setTree_valuation(String tree_valuation) { this.tree_valuation = tree_valuation; }

	    public String getNo_of_trees() { return no_of_trees; }
	    public void setNo_of_trees(String no_of_trees) { this.no_of_trees = no_of_trees; }

	    public String getTree_valuation_status() { return tree_valuation_status; }
	    public void setTree_valuation_status(String tree_valuation_status) { this.tree_valuation_status = tree_valuation_status; }

	    public String getUnit_rate_of_trees() { return unit_rate_of_trees; }
	    public void setUnit_rate_of_trees(String unit_rate_of_trees) { this.unit_rate_of_trees = unit_rate_of_trees; }

	    public String getTrees_compensation() { return trees_compensation; }
	    public void setTrees_compensation(String trees_compensation) { this.trees_compensation = trees_compensation; }
	}
	
	private List<TreeRow> treeList;
	public List<TreeRow> getTreeList() { return treeList; }
	public void setTreeList(List<TreeRow> treeList) { this.treeList = treeList; }
	
	
	
	public boolean checkNullOrEmpty() throws IllegalAccessException {
		boolean flag = true;
		try {
			for (Field f : getClass().getDeclaredFields())
		        if (!StringUtils.isEmpty(f.get(this)))
		        	flag = false;
		} catch (Exception e) {
			
		}
	    
	    return flag;            
	}
	private boolean fullAccess;

	public boolean isFullAccess() {
	    return fullAccess;
	}

	public void setFullAccess(boolean fullAccess) {
	    this.fullAccess = fullAccess;
	}
	
}
