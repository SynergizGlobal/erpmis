package com.swr.swrbackend.DTO;

import java.util.List;

import org.springframework.web.multipart.MultipartFile;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.Setter;
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Setter
public class Structure {
	private String structure_id,work_id_fk,work_id,contract_id_fk,department_fk,structure_type_fk,structure,structure_count,
	work_name,work_short_name,user_type_fk,user_id,user_role_code,contract_name,contract_short_name,department_name,project_id_fk,project_name,structure_type,
	id, uploaded_file, status, remarks, uploaded_by_user_id_fk, uploaded_on,contract_id,responsible_people_id_fk,user_name,designation,work_status_fk, unit, value,structure_file_type
	,structure_id_fk, structure_detail,name,attachment,structure_file_type_fk,created_date,structure_value,target_date,estimated_cost,estimated_cost_units,construction_start_date
	,revised_completion,structure_name,structure_details_type,fob_details_type,fob_details_location,valueDate,structure_details_location,latitude,longitude,commissioning_date,actual_completion_date,completion_cost,completion_cost_units,structure_file_id,created_by_user_id_fk;
private int [] subRowsLengths;
  
private MultipartFile structureFile;
private MultipartFile[] structureFiles;

private String [] structure_type_fks,structure_ids,structures,responsible_people_id_fks,contracts_id_fk,ids,structure_values,structure_file_type_fks,names,structureFiless
	,structure_details,work_status_fks,target_dates,estimated_costs,estimated_cost_unitss,construction_start_dates,revised_completions,remarkss,contracts
	,structure_file_types,structureDocumentNames,structureFileNames,structure_file_ids,structure_detailss,structure_names,latitudes,longitudes;

private List<Structure> structureList;
private List<Structure> structureListInactive;
private List<Structure> structureSubList;
private List<Structure> structureSubListInactive;
private List<Structure> structureSubList2;
private List<Structure> executivesList;
private List<Structure> documentsList;
private List<Structure> structureDetailsList;
private List<Structure> structureDetailsList1;
private List<Structure> contractsLists;
private List<Structure> responsiblePeopleLists;

private String bridge_type;
private Integer bridge_no_of_piers;

private String[] bridge_pier_names;
private String[] bridge_pier_foundations;
private String[] bridge_pier_piles;
private String[] bridge_pier_lifts;

private String[] bridge_span_labels;
private String[] bridge_span_types;
private String[] bridge_span_girders;

private Structure bridgeDetail;
private List<Structure> bridgePiersList;
private List<Structure> bridgeSpansList;

private Long bridge_detail_id; 
private String pier_name;
private String foundation_type;
private Integer piles;
private Integer lifts;
private String span_label;
private String span_type;
private Integer girders;
private String railway_block_required;



//Generic — reused across all detail types for upsert/delete reconciliation
private String[] detail_ids;          // existing row PKs (formation_detail_id, trackwork_detail_id, etc.) or empty string for new rows

//Shared between formation + trackwork
private String[] from_chainages;
private String[] to_chainages;

//Formation-only
private String[] activity_fks;
private String[] side_slopes;

//Trackwork-only
private String[] length_tkms;

//Station-work-only
private String[] component_fks;
private String[] available_flags;
private String[] station_descriptions;   // distinct name to avoid clashing with remarkss

//Electrification-only
private String[] mast_numbers;
private String[] chainages;              // shared with electrical_facility below

//Electrical-facility-only
private String[] building_type_fks;
private String[] facility_numbers;



private String from_chainage;
private String to_chainage;
private String activity_fk;
private String side_slope;
private String length_tkm;
private String component_fk;
private String available_flag;
private String description;
private String mast_number;
private String chainage;
private String building_type_fk;
private String number;


}
