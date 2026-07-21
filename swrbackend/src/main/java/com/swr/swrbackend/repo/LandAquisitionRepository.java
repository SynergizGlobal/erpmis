package com.swr.swrbackend.repo;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Date;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import javax.sql.DataSource;
import jakarta.transaction.Transactional;

import org.springframework.jdbc.core.namedparam.SqlParameterSource;
import org.springframework.jdbc.datasource.DataSourceTransactionManager;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.apache.log4j.Logger;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.jdbc.core.BeanPropertyRowMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.namedparam.BeanPropertySqlParameterSource;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.jdbc.core.namedparam.SqlParameterSource;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.TransactionStatus;
import org.springframework.transaction.support.DefaultTransactionDefinition;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.WebDataBinder;
import org.springframework.web.bind.annotation.InitBinder;
import org.springframework.web.multipart.MultipartFile;

import com.swr.swrbackend.DTO.FormHistory;
import com.swr.swrbackend.DTO.LandAcquisition;
import com.swr.swrbackend.DTO.Mail;
import com.swr.swrbackend.DTO.Messages;
import com.swr.swrbackend.common.CommonConstants;
import com.swr.swrbackend.common.CommonMethods;
import com.swr.swrbackend.common.DBConnectionHandler;
import com.swr.swrbackend.common.EMailSender;
import com.swr.swrbackend.common.FileUploads;
import com.swr.swrbackend.reference.model.LandAcquisitionProcess;
import com.swr.swrbackend.DTO.LandAcquisition.TreeRow;
import com.swr.swrbackend.common.DateParser;


@Repository
public class LandAquisitionRepository implements ILandAquisitionRepo{
	public static Logger logger = Logger.getLogger(LandAcquisitionDaoImpl.class);

	@Autowired
	DataSource dataSource;
	
	@Autowired
	JdbcTemplate jdbcTemplate ;

	@Autowired
	DataSourceTransactionManager transactionManager;
	
	@Autowired
	FormsHistoryDao formsHistoryDao;
	
	@Override
	public List<LandAcquisition> getLandSectionDetails(LandAcquisition obj) throws Exception {
	    List<LandAcquisition> objsList = new ArrayList<>();
	    try {
	        System.out.println("=== getLandSectionDetails DAO CALLED ===");
	        System.out.println("project_id_fk = " + obj.getProject_id_fk());
	        System.out.println("type_of_land  = " + obj.getType_of_land());

	        String typeOfLand = obj.getType_of_land();
	        String tableName  = "";

	        if ("Private".equalsIgnoreCase(typeOfLand)) {
	            tableName = "private_land";
	        } else if ("Government".equalsIgnoreCase(typeOfLand)) {
	            tableName = "government_land";
	        } else if ("Forest".equalsIgnoreCase(typeOfLand)) {
	            tableName = "forest_land";
	        } else {
	            System.out.println("UNKNOWN type_of_land: [" + typeOfLand + "]");
	            return objsList;
	        }

	        System.out.println("Using table: " + tableName);

	        // ── QUERY 1: section/district/village from land table ──
	        String qry = "SELECT DISTINCT " +
	                "    pl.section      AS section, " +
	                "    pl.district     AS district, " +
	                "    pl.village      AS village, " +
	                "    pl.taluka       AS taluka, " +
	                "    pl.sub_division AS sub_division, " +
	                "    pl.collector    AS collector " +
	                "FROM " + tableName + " pl " +
	                "INNER JOIN land_acquisition_process lap " +
	                "    ON pl.lap_id_fk = lap.lap_id " +
	                "WHERE lap.project_id = ?";

	        objsList = jdbcTemplate.query(qry,
	                new Object[]{obj.getProject_id_fk()},
	                new BeanPropertyRowMapper<>(LandAcquisition.class));

	        // ── QUERY 2: sub_category from la_sub_category ──
	        String subCatQry = "SELECT id AS la_sub_category_fk, " +
	                "la_sub_category AS sub_category_of_land " +
	                "FROM la_sub_category " +
	                "WHERE la_category_fk = ?";

	        List<LandAcquisition> subCatList = jdbcTemplate.query(subCatQry,
	                new Object[]{typeOfLand},
	                new BeanPropertyRowMapper<>(LandAcquisition.class));

	        // ── Merge both lists ──
	        objsList.addAll(subCatList);

	    } catch (Exception e) {
	        e.printStackTrace();
	        throw new Exception(e);
	    }
	    return objsList;
	}
	
	@Override
	public List<LandAcquisition> getLandAcquisitionList(LandAcquisition obj, int startIndex, int offset, String searchParameter) throws Exception {
		List<LandAcquisition> objsList = null;
		try {
			String qry = "select distinct la_id, survey_number, li.remarks, li.area_to_be_acquired, li.area_acquired, "
			        + "li.la_land_status_fk, li.project_id_fk, p.project_name, "
			        + "COALESCE(li.category_fk, c.la_category) as type_of_land, "
			        + "sc.la_sub_category as sub_category_of_land, la_sub_category_fk, village, area_of_plot, "
			        + "modified_by, TO_CHAR(modified_date,'DD-MM-YYYY') as modified_date "
			        + "from la_land_identification li "
			        + "left join land_executives le on li.project_id_fk = le.project_id_fk "
			        + "left join project p on li.project_id_fk = p.project_id "
			        + "left join la_sub_category sc on li.la_sub_category_fk = sc.id "
			        + "left join la_category c on sc.la_category_fk = c.la_category "
			        + "where c.la_category is not null and c.la_category <> '' and la_id is not null ";
			int arrSize = 0;
			
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getLa_land_status_fk())) {
				qry = qry + " and la_land_status_fk = ? ";
				arrSize++;
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				qry = qry + " and li.project_id_fk = ? ";
				arrSize++;
			}	
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getVillage())) {
				qry = qry + " and village = ? ";
				arrSize++;
			}	
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getType_of_land())) {
				qry = qry + " and c.la_category = ? ";
				arrSize++;
			}	
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getSub_category_of_land())) {
				qry = qry + " and sc.la_sub_category = ? ";
				arrSize++;
			}	
			if(!StringUtils.isEmpty(obj) &&  !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
				qry = qry + " and le.executive_user_id_fk = ? ";
				arrSize++;
			}
			if(!StringUtils.isEmpty(searchParameter)) {
				qry = qry + " and (li.project_id_fk like ? or  survey_number like ? or village like ?"
						+ " or c.la_category like ? or sc.la_sub_category like ? or area_of_plot like ?)";
				arrSize++;
				arrSize++;
				arrSize++;
				arrSize++;
				arrSize++;
				arrSize++;
			}	
			
			if(!StringUtils.isEmpty(startIndex) && !StringUtils.isEmpty(offset)) {
				qry = qry + " ORDER BY la_id ASC offset ? rows  fetch next ? rows only";
				arrSize++;
				arrSize++;
			}	

			Object[] pValues = new Object[arrSize];
			int i = 0;
			
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getLa_land_status_fk())) {
				pValues[i++] = obj.getLa_land_status_fk();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				pValues[i++] = obj.getProject_id_fk();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getVillage())) {
				pValues[i++] = obj.getVillage();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getType_of_land())) {
				pValues[i++] = obj.getType_of_land();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getSub_category_of_land())) {
				pValues[i++] = obj.getSub_category_of_land();
			}
			if(!StringUtils.isEmpty(obj) &&  !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
				pValues[i++] = obj.getUser_id();
			}
			if(!StringUtils.isEmpty(searchParameter)) {
				pValues[i++] = "%"+searchParameter+"%";
				pValues[i++] = "%"+searchParameter+"%";
				pValues[i++] = "%"+searchParameter+"%";
				pValues[i++] = "%"+searchParameter+"%";
				pValues[i++] = "%"+searchParameter+"%";
				pValues[i++] = "%"+searchParameter+"%";
			}
			if(!StringUtils.isEmpty(startIndex) && !StringUtils.isEmpty(offset)) {
				pValues[i++] = startIndex;
				pValues[i++] = offset;
			}
			
		    objsList = jdbcTemplate.query( qry,pValues, new BeanPropertyRowMapper<LandAcquisition>(LandAcquisition.class));

		}catch(Exception e){ 
			e.printStackTrace();
			throw new Exception(e);
		}
		return objsList;
	}

	@Override
	public int getTotalRecords(LandAcquisition obj, String searchParameter) throws Exception {
		int totalRecords = 0;
		try {
			String qry ="select count(distinct la_id) as total_records from la_land_identification li "
					+ "left join land_executives le on li.project_id_fk = le.project_id_fk  "+
					"left join project p on li.project_id_fk = p.project_id "
					+"left join la_sub_category sc on li.la_sub_category_fk = sc.id "
					+"left join la_category c on sc.la_category_fk = c.la_category "
					+"where  c.la_category is not null and c.la_category <> '' and la_id is not null  ";
			int arrSize = 0;
			
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getLa_land_status_fk())) {
				qry = qry + " and la_land_status_fk = ? ";
				arrSize++;
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				qry = qry + " and li.project_id_fk = ? ";
				arrSize++;
			}	
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getVillage())) {
				qry = qry + " and village = ? ";
				arrSize++;
			}	
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getType_of_land())) {
				qry = qry + " and c.la_category = ? ";
				arrSize++;
			}	
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getSub_category_of_land())) {
				qry = qry + " and sc.la_sub_category = ? ";
				arrSize++;
			}	
			if(!StringUtils.isEmpty(obj) &&  !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
				qry = qry + " and le.executive_user_id_fk = ? ";
				arrSize++;
			}
			if(!StringUtils.isEmpty(searchParameter)) {
				qry = qry + " and (li.project_id_fk like ? or survey_number like ? or village like ?"
						+ " or c.la_category like ? or sc.la_sub_category like ? or area_of_plot like ?)";
				arrSize++;
				arrSize++;
				arrSize++;
				arrSize++;
				arrSize++;
				arrSize++;
			}	
			
			Object[] pValues = new Object[arrSize];
			int i = 0;
			
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getLa_land_status_fk())) {
				pValues[i++] = obj.getLa_land_status_fk();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				pValues[i++] = obj.getProject_id_fk();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getVillage())) {
				pValues[i++] = obj.getVillage();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getType_of_land())) {
				pValues[i++] = obj.getType_of_land();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getSub_category_of_land())) {
				pValues[i++] = obj.getSub_category_of_land();
			}
			if(!StringUtils.isEmpty(obj) &&  !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
				pValues[i++] = obj.getUser_id();
			}
			if(!StringUtils.isEmpty(searchParameter)) {
				pValues[i++] = "%"+searchParameter+"%";
				pValues[i++] = "%"+searchParameter+"%";
				pValues[i++] = "%"+searchParameter+"%";
				pValues[i++] = "%"+searchParameter+"%";
				pValues[i++] = "%"+searchParameter+"%";
				pValues[i++] = "%"+searchParameter+"%";
			}
			
			totalRecords = jdbcTemplate.queryForObject( qry,pValues,Integer.class);

		}catch(Exception e){ 
			throw new Exception(e);
		}
		return totalRecords;
	}


	@Override
	public List<LandAcquisition> getLandAcquisitionVillagesList(LandAcquisition obj) throws Exception {
		List<LandAcquisition> objsList = null;
		try {
			String qry = "SELECT village from la_land_identification li " + 
					 "left join land_executives le on li.project_id_fk = le.project_id_fk  "+
					"left join project p on li.project_id_fk = p.project_id "+
					"left join la_sub_category sc on li.la_sub_category_fk = sc.id "
					+"left join la_category c on sc.la_category_fk = c.la_category "+
					"where village is not null and village <> '' ";
			int arrSize = 0;
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getLa_land_status_fk())) {
				qry = qry + " and la_land_status_fk = ? ";
				arrSize++;
			}	
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				qry = qry + " and li.project_id_fk = ? ";
				arrSize++;
			}	
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getVillage())) {
				qry = qry + " and village = ? ";
				arrSize++;
			}	
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getType_of_land())) {
				qry = qry + " and la_category = ? ";
				arrSize++;
			}	
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getSub_category_of_land())) {
				qry = qry + " and la_sub_category = ? ";
				arrSize++;
			}		
			if(!StringUtils.isEmpty(obj) &&  !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
				qry = qry + " and le.executive_user_id_fk = ? ";
				arrSize++;
			}
			qry = qry + " GROUP BY village ";
			Object[] pValues = new Object[arrSize];
			int i = 0;
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getLa_land_status_fk())) {
				pValues[i++] = obj.getLa_land_status_fk();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				pValues[i++] = obj.getProject_id_fk();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getVillage())) {
				pValues[i++] = obj.getVillage();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getType_of_land())) {
				pValues[i++] = obj.getType_of_land();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getSub_category_of_land())) {
				pValues[i++] = obj.getSub_category_of_land();
			}
			if(!StringUtils.isEmpty(obj) &&  !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
				pValues[i++] = obj.getUser_id();
			}
		    objsList = jdbcTemplate.query( qry,pValues, new BeanPropertyRowMapper<LandAcquisition>(LandAcquisition.class));
		}catch(Exception e){ 
			throw new Exception(e);
		}
		return objsList;
	}

	@Override
	public List<LandAcquisition> getLandAcquisitionTypesOfLandsList(LandAcquisition obj) throws Exception {
		List<LandAcquisition> objsList = null;
		try {
			String qry = "SELECT c.la_category as type_of_land from la_land_identification li " + 
					 "left join land_executives le on li.project_id_fk = le.project_id_fk  "+
					"left join project p on li.project_id_fk = p.project_id "+
					"left join la_sub_category sc on li.la_sub_category_fk = sc.id "
					+"left join la_category c on sc.la_category_fk = c.la_category "+
					"where c.la_category is not null and c.la_category <> '' ";
			int arrSize = 0;
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getLa_land_status_fk())) {
				qry = qry + " and la_land_status_fk = ? ";
				arrSize++;
			}	
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				qry = qry + " and li.project_id_fk = ? ";
				arrSize++;
			}	
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getVillage())) {
				qry = qry + " and village = ? ";
				arrSize++;
			}	
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getType_of_land())) {
				qry = qry + " and la_category = ? ";
				arrSize++;
			}	
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getSub_category_of_land())) {
				qry = qry + " and la_sub_category = ? ";
				arrSize++;
			}		
			if(!StringUtils.isEmpty(obj) &&  !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
				qry = qry + " and le.executive_user_id_fk = ? ";
				arrSize++;
			}
			qry = qry + " GROUP BY la_category ";
			Object[] pValues = new Object[arrSize];
			int i = 0;
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getLa_land_status_fk())) {
				pValues[i++] = obj.getLa_land_status_fk();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				pValues[i++] = obj.getProject_id_fk();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getVillage())) {
				pValues[i++] = obj.getVillage();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getType_of_land())) {
				pValues[i++] = obj.getType_of_land();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getSub_category_of_land())) {
				pValues[i++] = obj.getSub_category_of_land();
			}
			if(!StringUtils.isEmpty(obj) &&  !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
				pValues[i++] = obj.getUser_id();
			}
		    objsList = jdbcTemplate.query( qry,pValues, new BeanPropertyRowMapper<LandAcquisition>(LandAcquisition.class));
		}catch(Exception e){ 
			throw new Exception(e);
		}
		return objsList;
	}

	@Override
	public List<LandAcquisition> getLandAcquisitionSubCategoryList(LandAcquisition obj) throws Exception {
		List<LandAcquisition> objsList = null;
		try {
			String qry = "SELECT distinct sc.la_sub_category as sub_category_of_land from la_land_identification li " + 
					 "left join land_executives le on li.project_id_fk = le.project_id_fk  "+
					"left join project p on li.project_id_fk = p.project_id "+
					"left join la_sub_category sc on li.la_sub_category_fk = sc.id "
					+"left join la_category c on sc.la_category_fk = c.la_category "+
					"where la_sub_category is not null and la_sub_category <> '' ";
			int arrSize = 0;
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getLa_land_status_fk())) {
				qry = qry + " and la_land_status_fk = ? ";
				arrSize++;
			}	
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				qry = qry + " and li.project_id_fk = ? ";
				arrSize++;
			}	
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getVillage())) {
				qry = qry + " and village = ? ";
				arrSize++;
			}	
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getType_of_land())) {
				qry = qry + " and la_category = ? ";
				arrSize++;
			}	
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getSub_category_of_land())) {
				qry = qry + " and la_sub_category = ? ";
				arrSize++;
			}	
			if(!StringUtils.isEmpty(obj) &&  !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
				qry = qry + " and le.executive_user_id_fk = ? ";
				arrSize++;
			}
			qry = qry + " GROUP BY la_sub_category ";
			Object[] pValues = new Object[arrSize];
			int i = 0;
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getLa_land_status_fk())) {
				pValues[i++] = obj.getLa_land_status_fk();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				pValues[i++] = obj.getProject_id_fk();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getVillage())) {
				pValues[i++] = obj.getVillage();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getType_of_land())) {
				pValues[i++] = obj.getType_of_land();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getSub_category_of_land())) {
				pValues[i++] = obj.getSub_category_of_land();
			}
			if(!StringUtils.isEmpty(obj) &&  !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
				pValues[i++] = obj.getUser_id();
			}
		    objsList = jdbcTemplate.query( qry,pValues, new BeanPropertyRowMapper<LandAcquisition>(LandAcquisition.class));
		}catch(Exception e){ 
			throw new Exception(e);
		}
		return objsList;
	}

	@Override
	public List<LandAcquisition> getStatusList() throws Exception {
		List<LandAcquisition> objsList = null;
		try {
			String qry ="select status from la_status ";
			objsList = jdbcTemplate.query( qry, new BeanPropertyRowMapper<LandAcquisition>(LandAcquisition.class));	
		}catch(Exception e){ 
		throw new Exception(e); 
		}
		return objsList;
	}

	@Override
	public LandAcquisition getLandAcquisitionForm(LandAcquisition obj) throws Exception {					
		LandAcquisition LADetails = null;
		try {
			String qry = "SELECT li.la_id, li.project_id_fk, p.project_name, "
			        + "li.survey_number, li.special_feature, li.section, li.district, li.sub_division, "
			        + "li.village, li.taluka, li.chainage_from, li.chainage_to, li.area_of_plot, "
			        + "li.area_to_be_acquired, li.area_acquired, li.length_to_be_acquired, li.length_acquired, "
			        + "li.width_to_be_acquired, li.width_acquired, "
			        + "li.row_width, "
			        + "TO_CHAR(li.final_handover_date,'DD-MM-YYYY') AS final_handover_date, "
			        + "li.issue_id, li.land_category, "
			        + "li.remarks, li.issues, "
			        + "COALESCE(li.category_fk, c.la_category) as type_of_land, "
			        + "li.la_sub_category_fk as sub_category, "
			        + "sc.la_sub_category as sub_category_of_land, "
			        + "li.la_land_status_fk, "

			        // Government
			        + "TO_CHAR(lg2.proposal_submission,'DD-MM-YYYY') AS ProposalSubmission_date, "
			        + "TO_CHAR(lg2.noc,'DD-MM-YYYY') AS NOC_date, "
			        + "TO_CHAR(lg2.valuation_date,'DD-MM-YYYY') AS valuation_date_govt, "
			        + "lg2.valuation_amount AS valuation_amount_govt, "
			        + "TO_CHAR(lg2.approval_for_payment,'DD-MM-YYYY') AS Payment_Approval_date, "
			        + "TO_CHAR(lg2.payment_date,'DD-MM-YYYY') AS Payment_date_govt, "
			        + "lg2.payment_amount AS Amount_Paid_govt, "
			        + "TO_CHAR(lg2.transfer,'DD-MM-YYYY') AS Transfer_date, "

			        // Forest
			        + "lf2.proposal_submission AS Proposal_Submission_date, "
			        + "lf2.submission_to_dy_cfo AS STD_date, "
			        + "lf2.submission_to_ccf AS Stc_date, "
			        + "lf2.submission_to_nodal_officer AS STN_date, "
			        + "lf2.submission_to_revenue_secretary_mantralaya AS STR_date, "
			        + "lf2.transfer AS TR_date, "
			        + "lf2.regional_office_submission AS ROB_date, "
			        + "lf2.regional_office_approval AS RO_date, "
			        + "lf2.valuation_by_cfo AS CFO_valuation_date, "
			        + "lf2.valuation_amount AS valuation_amount_forest, "
			        + "lf2.verification AS verification_date, "
			        + "lf2.clearance AS Clearance_date, "
			        + "lf2.payment_date AS Payment_date_forest, "
			        + "lf2.Payment AS payment_amount_forest, "
			        + "lf2.Possession AS Possession_date_forest, "

			        // Private
			        + "TO_CHAR(lpa2.proposal_submission,'DD-MM-YYYY') AS proposal_submission_private, "
			        + "TO_CHAR(lpa2.date_of_mutation,'DD-MM-YYYY') AS date_of_mutation, "
			        + "TO_CHAR(lpa2.date_of_possession,'DD-MM-YYYY') AS date_of_possession_private, "
			        + "TO_CHAR(lpa2.final_handover_date,'DD-MM-YYYY') AS final_handover_date_private, "
			        + "TO_CHAR(lpa2.stage_20a_date,'DD-MM-YYYY') AS stage_20a_date, lpa2.stage_20a_status, lpa2.stage_20a_remarks, "
			        + "TO_CHAR(lpa2.stage_20b_date,'DD-MM-YYYY') AS stage_20b_date, lpa2.stage_20b_status, lpa2.stage_20b_remarks, "
			        + "TO_CHAR(lpa2.stage_20c_date,'DD-MM-YYYY') AS stage_20c_date, lpa2.stage_20c_status, lpa2.stage_20c_remarks, "
			        + "TO_CHAR(lpa2.stage_20d_date,'DD-MM-YYYY') AS stage_20d_date, lpa2.stage_20d_status, lpa2.stage_20d_remarks, "
			        + "TO_CHAR(lpa2.stage_20e_date,'DD-MM-YYYY') AS stage_20e_date, lpa2.stage_20e_status, lpa2.stage_20e_remarks, "
			        + "TO_CHAR(lpa2.stage_20f_date,'DD-MM-YYYY') AS stage_20f_date, lpa2.stage_20f_status, lpa2.stage_20f_remarks, "
			        + "TO_CHAR(lpa2.stage_20h_date,'DD-MM-YYYY') AS stage_20h_date, lpa2.stage_20h_status, lpa2.stage_20h_remarks, "
			        + "lpa2.private_act_type AS private_act_type, "
			        + "TO_CHAR(lpa2.stage_11_date,'DD-MM-YYYY') AS stage_11_date, lpa2.stage_11_status, lpa2.stage_11_remarks, "
			        + "TO_CHAR(lpa2.stage_15_date,'DD-MM-YYYY') AS stage_15_date, lpa2.stage_15_status, lpa2.stage_15_remarks, "
			        + "TO_CHAR(lpa2.stage_19_date,'DD-MM-YYYY') AS stage_19_date, lpa2.stage_19_status, lpa2.stage_19_remarks, "
			        + "TO_CHAR(lpa2.stage_21_date,'DD-MM-YYYY') AS stage_21_date, lpa2.stage_21_status, lpa2.stage_21_remarks, "
			        + "TO_CHAR(lpa2.stage_23_date,'DD-MM-YYYY') AS stage_23_date, lpa2.stage_23_status, lpa2.stage_23_remarks, "
			        + "TO_CHAR(lpa2.stage_25_date,'DD-MM-YYYY') AS stage_25_date, lpa2.stage_25_status, lpa2.stage_25_remarks, "
			        + "TO_CHAR(lpa2.jm_fee_letter_received_date,'DD-MM-YYYY') AS jm_fee_letter_received_date, "
			        + "TO_CHAR(lpa2.jm_fee_paid_date,'DD-MM-YYYY') AS jm_fee_paid_date, "
			        + "TO_CHAR(lpa2.jm_start_date,'DD-MM-YYYY') AS jm_start_date, "
			        + "TO_CHAR(lpa2.jm_completion_date,'DD-MM-YYYY') AS jm_completion_date, "
			        + "TO_CHAR(lpa2.jm_sheet_date_to_cala,'DD-MM-YYYY') AS jm_sheet_date_to_sdo, "
			        + "lpa2.jm_remarks AS jm_remarks, lpa2.jm_approval AS jm_approval, "
			        + "TO_CHAR(lpa2.structure_survey,'DD-MM-YYYY') AS structure_survey, "
			        + "TO_CHAR(lpa2.structure_valuation,'DD-MM-YYYY') AS structure_valuation, "
			        + "lpa2.structure_valuation_status AS Structure_Valuation_Status, "
			        + "TO_CHAR(lpa2.borewell_survey,'DD-MM-YYYY') AS borewell_survey, "
			        + "TO_CHAR(lpa2.borewell_valuation,'DD-MM-YYYY') AS borewell_valuation, "
			        + "lpa2.borewell_valuation_status AS Borewell_Valuation_Status, "
			        + "TO_CHAR(lpa2.rfp_to_adtp,'DD-MM-YYYY') AS date_of_rfp_to_adtp, "
			        + "TO_CHAR(lpa2.date_of_rate_fixation_of_land,'DD-MM-YYYY') AS date_of_rate_fixation_of_land, "
			        + "TO_CHAR(lpa2.cala_demand_for_payment,'DD-MM-YYYY') AS CALA_Demand_For_Payment_date, "
			        + "TO_CHAR(lpa2.date_of_payment_approval,'DD-MM-YYYY') AS date_of_approval_for_payment, "
			        + "lpa2.valuation_remarks AS valuation_remarks, "
			        + "lpa2.valuation_issues AS valuation_issues, "
			        + "lpa2.name_of_the_owner, lpa2.unit_land_rate, "
			        + "lpa2.structure_compensation, lpa2.borewell_compensation, lpa2.land_compensation, "
			        + "lpa2.land_interest, lpa2.interest, lpa2.multiplier, "
			        + "lpa2.combined_compensation, lpa2.solatium, lpa2.total_compensation, "
			        + "TO_CHAR(lpa2.registration,'DD-MM-YYYY') AS rt_valuation_date, "
			        + "TO_CHAR(lpa2.consent_from_owner,'DD-MM-YYYY') AS co_valuation_date, "
			        + "TO_CHAR(lpa2.legal_search_report,'DD-MM-YYYY') AS lg_valuation_date, "
			        + "lpa2.trees_compensation AS total_trees_compensation, "
			        + "lpa2.unit_rate_of_trees AS total_unit_rate_of_trees, "
			        + "lpa2.compensation_remarks AS compensation_remarks "

			        + "FROM la_land_identification li "
			        + "LEFT JOIN la_government_land_acquisition lg2 ON li.la_id = lg2.la_id_fk "
			        + "LEFT JOIN la_forest_land_acquisition lf2 ON li.la_id = lf2.la_id_fk "
			        + "LEFT JOIN la_private_land_acquisition lpa2 ON li.la_id = lpa2.la_id_fk "
			        + "LEFT JOIN la_sub_category sc ON li.la_sub_category_fk = sc.id "
			        + "LEFT JOIN project p ON li.project_id_fk = p.project_id "
			        + "LEFT JOIN la_category c ON sc.la_category_fk = c.la_category "
			        + "WHERE li.la_id IS NOT NULL";
				int arrSize = 0;
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getLa_id())) {
				    qry = qry + " and la_id = ?";
				    arrSize++;
				}
				Object[] pValues = new Object[arrSize];
				int i = 0;
				// pValues[i++] = obj.getUser_id();
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getLa_id())) {
				    pValues[i++] = obj.getLa_id();
				}
	
				LADetails = (LandAcquisition) jdbcTemplate.queryForObject(qry, pValues, 
				    new BeanPropertyRowMapper<LandAcquisition>(LandAcquisition.class));
				
				if(!StringUtils.isEmpty(LADetails)) {
					String qry2 ="select id as la_file_id, la_id_fk, la_file_type_fk, name, attachment from la_files where la_id_fk = ? ";
					List<LandAcquisition> objList = jdbcTemplate.query( qry2,new Object[] {obj.getLa_id()}, new BeanPropertyRowMapper<LandAcquisition>(LandAcquisition.class));
					LADetails.setLaFilesList(objList);
					
					if ("Private".equalsIgnoreCase(LADetails.getType_of_land())) {
					    System.out.println("=== Fetching trees for la_id: " + obj.getLa_id());
					    String treeQry = "SELECT tree_type, "
					    	    + "TO_CHAR(tree_survey,'DD-MM-YYYY') AS tree_survey, "
					    	    + "TO_CHAR(tree_valuation,'DD-MM-YYYY') AS tree_valuation, "
					    	    + "no_of_trees, tree_valuation_status, unit_rate_of_trees, trees_compensation "
					    	    + "FROM private_land_trees "
					    	    + "WHERE private_land_fk = (SELECT id FROM la_private_land_acquisition WHERE la_id_fk = ?)";
					    try {
					        List<TreeRow> treeList = jdbcTemplate.query(treeQry,
					            new Object[]{obj.getLa_id()},
					            new BeanPropertyRowMapper<>(TreeRow.class));
					        LADetails.setTreeList(treeList);
					        System.out.println("Tree rows found: " + treeList.size());
					    } catch (Exception e) {
					        System.out.println("Tree query FAILED for: " + obj.getLa_id() + " — error: " + e.getMessage());
					        e.printStackTrace();   // ← print the real exception, don't swallow it
					    }
					}
				}
				
		}catch(Exception e) {
			throw new Exception(e);
		}
		return LADetails;
		}
	
	
	private String getAutoGeneratedLAId(LandAcquisition obj) {
	    String laId = obj.getProject_id_fk() + "-LA-0001"; // default if no record exists

	    try {
	        String qry = "SELECT project_id FROM project WHERE project_id = ?";
	        LandAcquisition workCodedObj = jdbcTemplate.queryForObject(
	            qry,
	            new Object[]{obj.getProject_id_fk()},
	            new BeanPropertyRowMapper<>(LandAcquisition.class)
	        );

	        // ── Postgres version ──
	        String qry2 = "SELECT COALESCE(MAX(CAST(REPLACE(la_id, ? || '-LA-', '') AS INT)), 0) + 1 " +
	                      "FROM la_land_identification WHERE la_id LIKE ?";

	        Integer nextVal = jdbcTemplate.queryForObject(
	            qry2,
	            new Object[]{workCodedObj.getProject_id(), workCodedObj.getProject_id() + "-LA-%"},
	            Integer.class
	        );

	        laId = workCodedObj.getProject_id() + "-LA-" + String.format("%04d", nextVal);

	    } catch (Exception e) {
	        e.printStackTrace();
	    }

	    return laId;
	}
	
	private Double toDouble(String value) {
	    if (value == null || value.trim().isEmpty()) return null;
	    try {
	        value = value.trim().replaceAll(",$", "").trim();
	        return Double.parseDouble(value);
	    } catch (NumberFormatException e) {
	        System.out.println("toDouble conversion failed for value: " + value);
	        return null;
	    }
	}

	@Override
	public boolean addLandAcquisition(LandAcquisition obj) throws Exception {
	    boolean flag = false;
	    TransactionDefinition def = new DefaultTransactionDefinition();
	    TransactionStatus status = transactionManager.getTransaction(def);
	    try {
	        String la_id = getAutoGeneratedLAId(obj);
	        obj.setLa_id(la_id);
	        NamedParameterJdbcTemplate namedParamJdbcTemplate = 
	            new NamedParameterJdbcTemplate(dataSource);

	        // ══════════════════════════════════════
	        // STEP 1 — INSERT MAIN TABLE
	        // ══════════════════════════════════════
	        String insertQry = "INSERT INTO la_land_identification "
	                + "(la_id, project_id_fk, survey_number, special_feature, "
	                + "section, district, sub_division, village, taluka, "       
	                + "la_sub_category_fk, "
	                + "chainage_from, chainage_to, area_of_plot, "
	                + "area_to_be_acquired, area_acquired, "
	                + "length_to_be_acquired, length_acquired, "
	                + "row_width, width_to_be_acquired, width_acquired, "                   
	                + "final_handover_date, issue_id, category_fk, land_category, "
	                + "remarks, issues, created_by, created_date) "
	                + "VALUES "
	                + "(:la_id, :project_id_fk, :survey_number, :special_feature, "
	                + ":section, :district, :sub_division, :village, :taluka, " 
	                + "CAST(NULLIF(:sub_category, '') AS INTEGER), "
	                + "CAST(NULLIF(:chainage_from, '') AS REAL), "
	                + "CAST(NULLIF(:chainage_to, '') AS REAL), "
	                + "CAST(NULLIF(:area_of_plot, '') AS REAL), "
	                + "CAST(NULLIF(:area_to_be_acquired, '') AS REAL), "
	                + "CAST(NULLIF(:area_acquired, '') AS REAL), "
	                + ":length_to_be_acquired, "                                  // varchar — no cast
	                + ":length_acquired, "                                        // varchar — no cast
	                + ":row_width, "                                              // varchar — no cast
	                + ":width_to_be_acquired, "                                   // varchar — no cast
	                + ":width_acquired, "                                         
	                + "CAST(NULLIF(:final_handover_date, '') AS DATE), "
	                + "CAST(NULLIF(:issue_id, '') AS INTEGER), "
	                + ":type_of_land, :land_category, "
	                + ":remarks, :issues, :created_by_user_id_fk, CURRENT_TIMESTAMP)";

	        BeanPropertySqlParameterSource paramSource = 
	            new BeanPropertySqlParameterSource(obj);
	        int count = namedParamJdbcTemplate.update(insertQry, paramSource);

	        if (count > 0) {
	            flag = true;

	            // ══════════════════════════════════════
	            // STEP 2 — INSERT CHILD TABLE BY LAND TYPE
	            // ══════════════════════════════════════
	            String typeOfLand = obj.getType_of_land();

	            if ("Forest".equalsIgnoreCase(typeOfLand)) {
	                // ── FOREST ──
	            	String forestQry = "INSERT INTO la_forest_land_acquisition "
	            	        + "(la_id_fk, proposal_submission, submission_to_dy_cfo, submission_to_ccf, "
	            	        + "submission_to_nodal_officer, submission_to_revenue_secretary_mantralaya, "
	            	        + "transfer, regional_office_submission, regional_office_approval, "
	            	        + "valuation_by_cfo, valuation_amount, verification, clearance, "
	            	        + "payment_approval, payment_date, Payment, Possession) "
	            	        + "VALUES "
	            	        + "(:la_id, "
	            	        + "CAST(NULLIF(:proposal_submission_date, '') AS DATE), "
	            	        + ":STD_date, :stc_date, "
	            	        + ":STN_date, :STR_date, "
	            	        + "CAST(NULLIF(:TR_date, '') AS DATE), "
	            	        + ":ROB_date, :RO_date, "
	            	        + ":CFO_valuation_date, "
	            	        + "CAST(NULLIF(:valuation_amount_forest, '') AS DOUBLE PRECISION), "
	            	        + ":verification_date, :clearance_date, "
	            	        + ":payment_approval, "
	            	        + "CAST(NULLIF(:payment_date_forest, '') AS DATE), "
	            	        + ":payment_amount_forest, :Possession_date_forest)";
	                paramSource = new BeanPropertySqlParameterSource(obj);
	                namedParamJdbcTemplate.update(forestQry, paramSource);

	            } else if ("Government".equalsIgnoreCase(typeOfLand)) {
	                // ── GOVERNMENT ──
	            	String govQry = "INSERT INTO la_government_land_acquisition "
	            		    + "(la_id_fk, "
	            		    + "proposal_submission, "
	            		    + "noc, "
	            		    + "valuation_date, "
	            		    + "valuation_amount, "
	            		    + "approval_for_payment, "
	            		    + "payment_date, "
	            		    + "payment_amount, "
	            		    + "transfer) "
	            		    + "VALUES "
	            		    + "(:la_id, "
	            		    + "CAST(NULLIF(:ProposalSubmission_date, '') AS DATE), "
	            		    + "CAST(NULLIF(:NOC_date, '') AS DATE), "
	            		    + "CAST(NULLIF(:valuation_date_govt, '') AS DATE), "
	            		    + "CAST(NULLIF(:valuation_amount_govt, '') AS DOUBLE PRECISION), "
	            		    + "CAST(NULLIF(:Payment_Approval_date, '') AS DATE), "
	            		    + "CAST(NULLIF(:Payment_date_govt, '') AS DATE), "
	            		    + "CAST(NULLIF(:Amount_Paid_govt, '') AS DOUBLE PRECISION), "
	            		    + "CAST(NULLIF(:Transfer_date, '') AS DATE))";
	                paramSource = new BeanPropertySqlParameterSource(obj);
	                namedParamJdbcTemplate.update(govQry, paramSource);

	            } else if ("Private".equalsIgnoreCase(typeOfLand)) {
	                // ── PRIVATE MAIN ──
	            	// ══════════════════════════════════════
	            	// STEP 2C — PRIVATE: la_private_land_acquisition
	            	// Actual DB columns match exactly what we have
	            	// ══════════════════════════════════════
	            	
	            	String privateQry = "INSERT INTO la_private_land_acquisition "
	            	        + "(la_id_fk, proposal_submission, date_of_mutation, date_of_possession, "
	            	        + "final_handover_date, private_act_type, "
	            	        + "stage_20a_date, stage_20a_status, stage_20a_remarks, "
	            	        + "stage_20b_date, stage_20b_status, stage_20b_remarks, "
	            	        + "stage_20c_date, stage_20c_status, stage_20c_remarks, "
	            	        + "stage_20d_date, stage_20d_status, stage_20d_remarks, "
	            	        + "stage_20e_date, stage_20e_status, stage_20e_remarks, "
	            	        + "stage_20f_date, stage_20f_status, stage_20f_remarks, "
	            	        + "stage_20h_date, stage_20h_status, stage_20h_remarks, "
	            	        + "stage_11_date, stage_11_status, stage_11_remarks, "
	            	        + "stage_15_date, stage_15_status, stage_15_remarks, "
	            	        + "stage_19_date, stage_19_status, stage_19_remarks, "
	            	        + "stage_21_date, stage_21_status, stage_21_remarks, "
	            	        + "stage_23_date, stage_23_status, stage_23_remarks, "
	            	        + "stage_25_date, stage_25_status, stage_25_remarks, "
	            	        + "jm_fee_letter_received_date, jm_fee_paid_date, jm_start_date, "
	            	        + "jm_completion_date, jm_sheet_date_to_cala, jm_remarks, jm_approval, "
	            	        + "structure_survey, structure_valuation, structure_valuation_status, "
	            	        + "borewell_survey, borewell_valuation, borewell_valuation_status, "
	            	        + "rfp_to_adtp, date_of_rate_fixation_of_land, "
	            	        + "cala_demand_for_payment, date_of_payment_approval, "
	            	        + "valuation_remarks, valuation_issues, "
	            	        + "name_of_the_owner, unit_land_rate, unit_rate_of_trees, "
	            	        + "structure_compensation, "               
	            	        + "borewell_compensation, land_compensation, "
	            	        + "land_interest, interest, multiplier, "
	            	        + "combined_compensation, solatium, total_compensation, "
	            	        + "registration, consent_from_owner, legal_search_report, trees_compensation, compensation_remarks) "
	            	        + "VALUES "
	            	        + "(:la_id, "
	            	        + "CAST(NULLIF(:proposal_submission_private, '') AS DATE), "
	            	        + "CAST(NULLIF(:date_of_mutation, '') AS DATE), "
	            	        + "CAST(NULLIF(:date_of_possession_private, '') AS DATE), "
	            	        + "CAST(NULLIF(:final_handover_date_private, '') AS DATE), "
	            	        + ":private_act_type, "
	            	        + "CAST(NULLIF(:stage_20a_date, '') AS DATE), :stage_20a_status, :stage_20a_remarks, "
	            	        + "CAST(NULLIF(:stage_20b_date, '') AS DATE), :stage_20b_status, :stage_20b_remarks, "
	            	        + "CAST(NULLIF(:stage_20c_date, '') AS DATE), :stage_20c_status, :stage_20c_remarks, "
	            	        + "CAST(NULLIF(:stage_20d_date, '') AS DATE), :stage_20d_status, :stage_20d_remarks, "
	            	        + "CAST(NULLIF(:stage_20e_date, '') AS DATE), :stage_20e_status, :stage_20e_remarks, "
	            	        + "CAST(NULLIF(:stage_20f_date, '') AS DATE), :stage_20f_status, :stage_20f_remarks, "
	            	        + "CAST(NULLIF(:stage_20h_date, '') AS DATE), :stage_20h_status, :stage_20h_remarks, "
	            	        + "CAST(NULLIF(:stage_11_date, '') AS DATE), :stage_11_status, :stage_11_remarks, "
	            	        + "CAST(NULLIF(:stage_15_date, '') AS DATE), :stage_15_status, :stage_15_remarks, "
	            	        + "CAST(NULLIF(:stage_19_date, '') AS DATE), :stage_19_status, :stage_19_remarks, "
	            	        + "CAST(NULLIF(:stage_21_date, '') AS DATE), :stage_21_status, :stage_21_remarks, "
	            	        + "CAST(NULLIF(:stage_23_date, '') AS DATE), :stage_23_status, :stage_23_remarks, "
	            	        + "CAST(NULLIF(:stage_25_date, '') AS DATE), :stage_25_status, :stage_25_remarks, "
	            	        + "CAST(NULLIF(:jm_fee_letter_received_date, '') AS DATE), "
	            	        + "CAST(NULLIF(:jm_fee_paid_date, '') AS DATE), "
	            	        + "CAST(NULLIF(:jm_start_date, '') AS DATE), "
	            	        + "CAST(NULLIF(:jm_completion_date, '') AS DATE), "
	            	        + "CAST(NULLIF(:jm_sheet_date_to_sdo, '') AS DATE), "     // maps into DB column jm_sheet_date_to_cala
	            	        + ":jm_remarks, :jm_approval, "
	            	        + "CAST(NULLIF(:structure_survey, '') AS DATE), "
	            	        + "CAST(NULLIF(:structure_valuation, '') AS DATE), "
	            	        + ":Structure_Valuation_Status, "
	            	        + "CAST(NULLIF(:borewell_survey, '') AS DATE), "
	            	        + "CAST(NULLIF(:borewell_valuation, '') AS DATE), "
	            	        + ":Borewell_Valuation_Status, "
	            	        + "CAST(NULLIF(:date_of_rfp_to_adtp, '') AS DATE), "
	            	        + "CAST(NULLIF(:date_of_rate_fixation_of_land, '') AS DATE), "
	            	        + "CAST(NULLIF(:CALA_Demand_For_Payment_date, '') AS DATE), "
	            	        + "CAST(NULLIF(:date_of_approval_for_payment, '') AS DATE), "
	            	        + ":valuation_remarks, :valuation_issues, "
	            	        + ":name_of_the_owner, :unit_land_rate, "
	            	        + "CAST(NULLIF(:total_unit_rate_of_trees, '') AS DOUBLE PRECISION), "
	            	        + "CAST(NULLIF(:structure_compensation, '') AS NUMERIC), "             
	            	        + "CAST(NULLIF(:borewell_compensation, '') AS NUMERIC), "
	            	        + "CAST(NULLIF(:land_compensation, '') AS NUMERIC), "
	            	        + "CAST(NULLIF(:land_interest, '') AS DOUBLE PRECISION), "
	            	        + "CAST(NULLIF(:interest, '') AS DOUBLE PRECISION), "
	            	        + ":multiplier, "
	            	        + ":combined_compensation, "
	            	        + "CAST(NULLIF(:solatium, '') AS DOUBLE PRECISION), "
	            	        + "CAST(NULLIF(:total_compensation, '') AS NUMERIC), "
	            	        + "CAST(NULLIF(:rt_valuation_date, '') AS DATE), "
	            	        + "CAST(NULLIF(:co_valuation_date, '') AS DATE), "
	            	        + "CAST(NULLIF(:lg_valuation_date, '') AS DATE), "
	            	        + "CAST(NULLIF(:total_trees_compensation, '') AS DOUBLE PRECISION), "
	            	        + ":compensation_remarks)";

	                
	                MapSqlParameterSource privateParams = new MapSqlParameterSource();
	                
	                // IDs and dates
	                privateParams.addValue("la_id", obj.getLa_id());
	                privateParams.addValue("proposal_submission_private", obj.getProposal_submission_private());
	                privateParams.addValue("date_of_mutation", obj.getDate_of_mutation());
	                privateParams.addValue("date_of_possession_private", obj.getDate_of_possession_private());
	                privateParams.addValue("final_handover_date_private", obj.getFinal_handover_date_private());
	                
	                // 20A-20H
	                privateParams.addValue("stage_20a_date", obj.getStage_20a_date());
	                privateParams.addValue("stage_20a_status", obj.getStage_20a_status());
	                privateParams.addValue("stage_20a_remarks", obj.getStage_20a_remarks());
	                privateParams.addValue("stage_20b_date", obj.getStage_20b_date());
	                privateParams.addValue("stage_20b_status", obj.getStage_20b_status());
	                privateParams.addValue("stage_20b_remarks", obj.getStage_20b_remarks());
	                privateParams.addValue("stage_20c_date", obj.getStage_20c_date());
	                privateParams.addValue("stage_20c_status", obj.getStage_20c_status());
	                privateParams.addValue("stage_20c_remarks", obj.getStage_20c_remarks());
	                privateParams.addValue("stage_20d_date", obj.getStage_20d_date());
	                privateParams.addValue("stage_20d_status", obj.getStage_20d_status());
	                privateParams.addValue("stage_20d_remarks", obj.getStage_20d_remarks());
	                privateParams.addValue("stage_20e_date", obj.getStage_20e_date());
	                privateParams.addValue("stage_20e_status", obj.getStage_20e_status());
	                privateParams.addValue("stage_20e_remarks", obj.getStage_20e_remarks());
	                privateParams.addValue("stage_20f_date", obj.getStage_20f_date());
	                privateParams.addValue("stage_20f_status", obj.getStage_20f_status());
	                privateParams.addValue("stage_20f_remarks", obj.getStage_20f_remarks());
	                privateParams.addValue("stage_20h_date", obj.getStage_20h_date());
	                privateParams.addValue("stage_20h_status", obj.getStage_20h_status());
	                privateParams.addValue("stage_20h_remarks", obj.getStage_20h_remarks());
	                
	                privateParams.addValue("private_act_type", obj.getPrivate_act_type());

	                privateParams.addValue("stage_11_date", obj.getStage_11_date());
	                privateParams.addValue("stage_11_status", obj.getStage_11_status());
	                privateParams.addValue("stage_11_remarks", obj.getStage_11_remarks());
	                privateParams.addValue("stage_15_date", obj.getStage_15_date());
	                privateParams.addValue("stage_15_status", obj.getStage_15_status());
	                privateParams.addValue("stage_15_remarks", obj.getStage_15_remarks());
	                privateParams.addValue("stage_19_date", obj.getStage_19_date());
	                privateParams.addValue("stage_19_status", obj.getStage_19_status());
	                privateParams.addValue("stage_19_remarks", obj.getStage_19_remarks());
	                privateParams.addValue("stage_21_date", obj.getStage_21_date());
	                privateParams.addValue("stage_21_status", obj.getStage_21_status());
	                privateParams.addValue("stage_21_remarks", obj.getStage_21_remarks());
	                privateParams.addValue("stage_23_date", obj.getStage_23_date());
	                privateParams.addValue("stage_23_status", obj.getStage_23_status());
	                privateParams.addValue("stage_23_remarks", obj.getStage_23_remarks());
	                privateParams.addValue("stage_25_date", obj.getStage_25_date());
	                privateParams.addValue("stage_25_status", obj.getStage_25_status());
	                privateParams.addValue("stage_25_remarks", obj.getStage_25_remarks());
	                
	                // JM
	                privateParams.addValue("jm_fee_letter_received_date", obj.getJm_fee_letter_received_date());
	                privateParams.addValue("jm_fee_paid_date", obj.getJm_fee_paid_date());
	                privateParams.addValue("jm_start_date", obj.getJm_start_date());
	                privateParams.addValue("jm_completion_date", obj.getJm_completion_date());
	                privateParams.addValue("jm_sheet_date_to_sdo", obj.getJm_sheet_date_to_sdo());
	                privateParams.addValue("jm_remarks", obj.getJm_remarks());
	                privateParams.addValue("jm_approval", obj.getJm_approval());
	                privateParams.addValue("structure_survey", obj.getStructure_survey());
	                privateParams.addValue("structure_valuation", obj.getStructure_valuation());
	                privateParams.addValue("Structure_Valuation_Status", obj.getStructure_Valuation_Status());
	                privateParams.addValue("borewell_survey", obj.getBorewell_survey());
	                privateParams.addValue("borewell_valuation", obj.getBorewell_valuation());
	                privateParams.addValue("Borewell_Valuation_Status", obj.getBorewell_Valuation_Status());
	                privateParams.addValue("date_of_rfp_to_adtp", obj.getDate_of_rfp_to_adtp());
	                privateParams.addValue("date_of_rate_fixation_of_land", obj.getDate_of_rate_fixation_of_land());
	                privateParams.addValue("CALA_Demand_For_Payment_date", obj.getCALA_Demand_For_Payment_date());
	                privateParams.addValue("date_of_approval_for_payment", obj.getDate_of_approval_for_payment());
	                privateParams.addValue("valuation_remarks", obj.getValuation_remarks());
	                privateParams.addValue("valuation_issues", obj.getValuation_issues());
	                
	                // Compensation — convert String to Double for float/decimal columns
	                privateParams.addValue("name_of_the_owner", obj.getName_of_the_owner());
	                privateParams.addValue("unit_land_rate", obj.getUnit_land_rate());
	                privateParams.addValue("unit_rate_of_trees", toDouble(obj.getTotal_unit_rate_of_trees()));
	                privateParams.addValue("structure_compensation", toDouble(obj.getStructure_compensation()));
	                privateParams.addValue("borewell_compensation", toDouble(obj.getBorewell_compensation()));
	                privateParams.addValue("land_compensation", toDouble(obj.getLand_compensation()));
	                privateParams.addValue("land_interest", toDouble(obj.getLand_interest()));
	                privateParams.addValue("interest", toDouble(obj.getInterest()));
	                privateParams.addValue("multiplier", obj.getMultiplier());           // varchar in DB
	                privateParams.addValue("combined_compensation", obj.getCombined_compensation()); // varchar in DB
	                privateParams.addValue("solatium", toDouble(obj.getSolatium()));
	                privateParams.addValue("total_compensation", toDouble(obj.getTotal_compensation()));
	                privateParams.addValue("rt_valuation_date", obj.getRt_valuation_date());
	                privateParams.addValue("co_valuation_date", obj.getCo_valuation_date());
	                privateParams.addValue("lg_valuation_date", obj.getLg_valuation_date());
	                privateParams.addValue("trees_compensation", toDouble(obj.getTotal_trees_compensation()));
	                privateParams.addValue("compensation_remarks", obj.getCompensation_remarks());


	                // ── PRIVATE TREES (multiple rows) ──
	                // ── Use KeyHolder to get generated id ──
	                KeyHolder keyHolder = new GeneratedKeyHolder();
	                namedParamJdbcTemplate.update(privateQry, paramSource, keyHolder, new String[]{"id"});
	                
	                // Get the generated id from la_private_land_acquisition
	                Number generatedId = keyHolder.getKey();
	                int private_land_id = (generatedId != null) ? generatedId.intValue() : 0;
	                
	                System.out.println("la_private_land_acquisition generated id = " + private_land_id);

	                // ── PRIVATE TREES — use private_land_id ──
	                if (obj.getTree_type() != null && obj.getTree_type().length > 0) {
	                	String treeQry = "INSERT INTO private_land_trees "
	                		    + "(private_land_fk, tree_type, tree_survey, "
	                		    + "tree_valuation, no_of_trees, "
	                		    + "tree_valuation_status, unit_rate_of_trees, trees_compensation) "
	                		    + "VALUES (?,?,CAST(NULLIF(?, '') AS DATE),CAST(NULLIF(?, '') AS DATE),?,?,?,?)";

	                    for (int i = 0; i < obj.getTree_type().length; i++) {
	                        
	                        // ← Parse dates for tree table
	                        String treeSurveyDate = null;
	                        String treeValDate = null;
	                        
	                        if (obj.getTree_survey_date() != null && i < obj.getTree_survey_date().length) {
	                            treeSurveyDate = DateParser.parse(obj.getTree_survey_date()[i]);
	                        }
	                        if (obj.getTree_valuation_date() != null && i < obj.getTree_valuation_date().length) {
	                            treeValDate = DateParser.parse(obj.getTree_valuation_date()[i]);
	                        }
	                        
	                        jdbcTemplate.update(treeQry,
	                            private_land_id,
	                            obj.getTree_type()[i],
	                            treeSurveyDate,    // ← parsed date
	                            treeValDate,       // ← parsed date
	                            obj.getNo_of_trees() != null && i < obj.getNo_of_trees().length ?
	                                obj.getNo_of_trees()[i] : null,
	                            obj.getTree_valuation_status() != null && i < obj.getTree_valuation_status().length ?
	                                obj.getTree_valuation_status()[i] : null,
	                            obj.getUnit_rate_of_trees() != null && i < obj.getUnit_rate_of_trees().length ?
	                                toDouble(obj.getUnit_rate_of_trees()[i]) : null,
	                            obj.getTrees_compensation() != null && i < obj.getTrees_compensation().length ?
	                                toDouble(obj.getTrees_compensation()[i]) : null
	                        );
	                    }
	                }
	            }

	            // ══════════════════════════════════════
	            // STEP 3 — FILES (same as existing code)
	            // ══════════════════════════════════════
	            int arraySize = 0;
	            if (!StringUtils.isEmpty(obj.getLaFileNames()) && 
	                obj.getLaFileNames().length > 0) {
	                obj.setLaFileNames(CommonMethods
	                    .replaceEmptyByNullInSringArray(obj.getLaFileNames()));
	                if (arraySize < obj.getLaFileNames().length)
	                    arraySize = obj.getLaFileNames().length;
	            }
	            if (!StringUtils.isEmpty(obj.getLa_file_typess()) && 
	                obj.getLa_file_typess().length > 0) {
	                obj.setLa_file_typess(CommonMethods
	                    .replaceEmptyByNullInSringArray(obj.getLa_file_typess()));
	                if (arraySize < obj.getLa_file_typess().length)
	                    arraySize = obj.getLa_file_typess().length;
	            }
	            if (!StringUtils.isEmpty(obj.getLaDocumentNames()) && 
	                obj.getLaDocumentNames().length > 0) {
	                obj.setLaDocumentNames(CommonMethods
	                    .replaceEmptyByNullInSringArray(obj.getLaDocumentNames()));
	                if (arraySize < obj.getLaDocumentNames().length)
	                    arraySize = obj.getLaDocumentNames().length;
	            }

	            String file_insert_qry = 
	                "INSERT INTO la_files (la_id_fk, la_file_type_fk, name, attachment) "
	                + "VALUES (:la_id, :la_file_type_fk, :name, :attachment)";

	            for (int f = 0; f < arraySize; f++) {
	                if (!StringUtils.isEmpty(obj.getLaFiles()) && 
	                    null != obj.getLaFiles()[f] && 
	                    !obj.getLaFiles()[f].isEmpty()) {
	                    String saveDirectory = 
	                        CommonConstants.LAND_ACQUISITION_FILE_SAVING_PATH;
	                    String fileName = null;
	                    MultipartFile multipartFile = obj.getLaFiles()[f];
	                    if (null != multipartFile && !multipartFile.isEmpty()) {
	                        fileName = multipartFile.getOriginalFilename();
	                    } else {
	                        fileName = obj.getLaDocumentFileNames()[f];
	                    }
	                    FileUploads.singleFileSaving(multipartFile, saveDirectory, fileName);
	                    obj.setAttachment(fileName);

	                    LandAcquisition fileObj = new LandAcquisition();
	                    fileObj.setLa_id(obj.getLa_id());
	                    fileObj.setLa_file_type_fk(obj.getLa_file_typess()[f]);
	                    fileObj.setName(obj.getLaDocumentNames()[f]);
	                    fileObj.setAttachment(fileName);
	                    paramSource = new BeanPropertySqlParameterSource(fileObj);
	                    namedParamJdbcTemplate.update(file_insert_qry, paramSource);
	                }
	            }

	            // ══════════════════════════════════════
	            // STEP 4 — FORM HISTORY (same as existing)
	            // ══════════════════════════════════════
	            FormHistory formHistory = new FormHistory();
	            formHistory.setCreated_by_user_id_fk(obj.getCreated_by_user_id_fk());
	            formHistory.setUser(obj.getDesignation() + " - " + obj.getUser_name());
	            formHistory.setModule_name_fk("Land Acquisition");
	            formHistory.setForm_name("Add Land Acquisition Details");
	            formHistory.setForm_action_type("Add");
	            formHistory.setForm_details("New Land Acquisition Details " 
	                + obj.getLa_id() + " Created");
	            formHistory.setProject_id_fk(obj.getProject_id_fk());
	            formsHistoryDao.saveFormHistory(formHistory);
	        }

	        transactionManager.commit(status);

	    } catch (Exception e) {
	        transactionManager.rollback(status);
	        e.printStackTrace();
	        throw new Exception(e);
	    }
	    return flag;
	}
	
	private String getLandExecutives(String project_id) throws Exception {
		String executives="";
		try {
			String qry = "SELECT  ISNULL(STRING_AGG((u.user_id) , ','),'') as  user_id FROM land_executives re " + 
					"LEFT JOIN [user] u on re.executive_user_id_fk = u.user_id left join project p on re.project_id_fk = p.project_id  where project_id=?";
			executives = (String) jdbcTemplate.queryForObject(qry, new Object[] { project_id }, String.class);
		} catch (Exception e) {
			throw new Exception(e);
		}		
		return executives;
	}	
	
	private String getLandExecutivesEmail(String project_id) throws Exception {
		String executivesEmail="";
		try {
			String qry = "SELECT  ISNULL(STRING_AGG(u.email_id , ','),'') as email_id FROM land_executives re " + 
					"LEFT JOIN [user] u on re.executive_user_id_fk = u.user_id left join project p on re.project_id_fk = p.project_id  where project_id=?";
			executivesEmail = (String) jdbcTemplate.queryForObject(qry, new Object[] { project_id }, String.class);
		} catch (Exception e) {
			throw new Exception(e);
		}		
		return executivesEmail;
	}	

	private String getSubCategoryLand(String id) throws Exception {
		Connection con = null;
		PreparedStatement stmt = null;
		ResultSet rs = null;
		String sub_category_of_land = null;;
		try{
			con = dataSource.getConnection();
			String qry = "SELECT  la_sub_category  FROM la_sub_category where id = ?";
			stmt = con.prepareStatement(qry);
			stmt.setString(1, id);
			rs = stmt.executeQuery();
			if(rs.next()) {
				sub_category_of_land = rs.getString("la_sub_category");
			}
		}catch(Exception e){ 		
			e.printStackTrace();
			throw new Exception(e);
		}
		finally {
			DBConnectionHandler.closeJDBCResoucrs(con, stmt, rs);
		}
		return sub_category_of_land;
	}

	@Override
	public List<LandAcquisition> getWorkListForLAForm(LandAcquisition obj) throws Exception {
		List<LandAcquisition> objsList = new ArrayList<LandAcquisition>();
		try {
			String qry = "select distinct work_id,work_name,work_short_name,work_code,project_id_fk,project_name "
					+ "from work w "
					+ "left join land_executives us on w.work_id = us.project_id_fk   "
					+ "LEFT OUTER JOIN project p ON project_id_fk = project_id "
					+ "where work_id is not null ";
					
			int arrSize = 0;
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				qry = qry + "and project_id_fk = ? ";
				arrSize++;
			}
			if(!StringUtils.isEmpty(obj) &&  !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
				qry = qry + " and us.executive_user_id_fk = ? ";
				arrSize++;
			}			
			
			
			
			Object[] pValues = new Object[arrSize];
			
			int i = 0;
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				pValues[i++] = obj.getProject_id_fk();
			}	
			if(!StringUtils.isEmpty(obj) &&  !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
				pValues[i++] = obj.getUser_id();
			}			
			
			objsList = jdbcTemplate.query( qry, pValues, new BeanPropertyRowMapper<LandAcquisition>(LandAcquisition.class));
			
		}catch(Exception e){ 
			e.printStackTrace();
			throw new Exception(e);
		}
		return objsList;
	}

	@Override
	public List<LandAcquisition> getProjectsList(LandAcquisition obj) throws Exception {
		List<LandAcquisition> objsList = new ArrayList<LandAcquisition>();
		try {
			String qry = "select distinct project_id,project_name "
					+ "from project p "
					+ "left join land_executives us on p.project_id = us.project_id_fk   "
					+ "where project_id is not null ";
			
					
			int arrSize = 0;
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				qry = qry + "and project_id_fk = ? ";
				arrSize++;
			}
			if(!StringUtils.isEmpty(obj) &&  !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
				qry = qry + " and us.executive_user_id_fk = ? ";
				arrSize++;
			}			
			
			
			
			Object[] pValues = new Object[arrSize];
			
			int i = 0;
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				pValues[i++] = obj.getProject_id_fk();
			}	
			if(!StringUtils.isEmpty(obj) &&  !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
				pValues[i++] = obj.getUser_id();
			}			
			
			objsList = jdbcTemplate.query( qry, pValues, new BeanPropertyRowMapper<LandAcquisition>(LandAcquisition.class));
			
		}catch(Exception e){ 
			e.printStackTrace();
			throw new Exception(e);
		}
		return objsList;
	}

	@Override
	public List<LandAcquisition> getLandsListForLAForm(LandAcquisition obj) throws Exception {
		List<LandAcquisition> objsList = null;
		try {
			String qry = "select la_category as type_of_land from la_category";
			objsList = jdbcTemplate.query( qry, new BeanPropertyRowMapper<LandAcquisition>(LandAcquisition.class));			
		}catch(Exception e){ 
			throw new Exception(e);
		}
		return objsList;
	}

	@Override
	public List<LandAcquisition> getSubCategorysListForLAForm(LandAcquisition obj) throws Exception {
		List<LandAcquisition> objsList = null;
		try {
			String qry = "select id,la_sub_category as sub_category_of_land,la_category_fk from la_sub_category";
			objsList = jdbcTemplate.query( qry, new BeanPropertyRowMapper<LandAcquisition>(LandAcquisition.class));			
		}catch(Exception e){ 
			throw new Exception(e);
		}
		return objsList;
	}	
	
	@Override
	public List<LandAcquisition> getLandCategoryList() throws Exception {
	    List<LandAcquisition> list = null;
	    try {
	    	String qry = "select category from land_category order by category asc";
	        list = jdbcTemplate.query(qry, new BeanPropertyRowMapper<LandAcquisition>(LandAcquisition.class));
	        System.out.println("DEBUG first row land_Type: " + (list != null && !list.isEmpty() ? list.get(0).getCategory() : "empty list"));
	    } catch (Exception e) {
	        e.printStackTrace();
	        throw new Exception(e);
	    }
	    return list;
	}
	
	@Override
	public List<LandAcquisition> getSubCategoryList(LandAcquisition obj) throws Exception {
		List<LandAcquisition> objsList = new ArrayList<LandAcquisition>();
		try {
			String qry = "select id,la_sub_category as sub_category_of_land, la_category_fk from la_sub_category ls "
					+ "LEFT OUTER JOIN la_category lc ON la_category_fk = la_category ";
					
			int arrSize = 0;
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getType_of_land())) {
				qry = qry + " where la_category_fk = ? ";
				arrSize++;
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getSub_category_of_land())) {
				qry = qry + " where la_sub_category  = ? ";
				arrSize++;
			}
			
			Object[] pValues = new Object[arrSize];
			
			int i = 0;
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getType_of_land())) {
				pValues[i++] = obj.getType_of_land();
			}	
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getSub_category_of_land())) {
				pValues[i++] = obj.getSub_category_of_land();
			}	
			objsList = jdbcTemplate.query( qry, pValues, new BeanPropertyRowMapper<LandAcquisition>(LandAcquisition.class));
		}catch(Exception e){ 
			e.printStackTrace();
			throw new Exception(e);
		}
		return objsList;
	}

	@Override
	public List<LandAcquisition> getLandsList(LandAcquisition obj) throws Exception {
		List<LandAcquisition> objsList = new ArrayList<LandAcquisition>();
		try {
			String sub_category_of_land = getSubCategoryLand(obj.getSub_category_of_land());
			obj.setSub_category_of_land(sub_category_of_land);
			String qry = "select id as category_id,la_category as type_of_land, ls.la_sub_category as sub_category_of_land from la_category lc "
					+ "LEFT OUTER JOIN la_sub_category ls ON la_category  = la_category_fk ";
					
			int arrSize = 0;
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getSub_category_of_land())) {
				qry = qry + " where la_sub_category  = ? ";
				arrSize++;
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getType_of_land())) {
				qry = qry + " where la_category = ? ";
				arrSize++;
			}
			qry = qry + " group by id,la_category,ls.la_sub_category";
			Object[] pValues = new Object[arrSize];
			
			int i = 0;
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getSub_category_of_land())) {
				pValues[i++] = obj.getSub_category_of_land();
			}	
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getType_of_land())) {
				pValues[i++] = obj.getType_of_land();
			}	
			
			objsList = jdbcTemplate.query( qry, pValues, new BeanPropertyRowMapper<LandAcquisition>(LandAcquisition.class));
		}catch(Exception e){ 
			e.printStackTrace();
			throw new Exception(e);
		}
		return objsList;
	}

	@Override
	public List<LandAcquisition> getIssueCatogoriesList() throws Exception {
		List<LandAcquisition> objsList = null;
		try {
			String qry ="select category from issue_category";
				objsList = jdbcTemplate.query( qry, new BeanPropertyRowMapper<LandAcquisition>(LandAcquisition.class));	
		}catch(Exception e){ 
		throw new Exception(e);
		}
		return objsList;
	}
	
	private String getJMApprovalandLandStatus(String column,String laid) throws Exception {
		String Status="";
		try {
			String qry = "SELECT ISNULL("+column+",'') AS "+column+" FROM la_land_identification WHERE la_id=?";
			Status = (String) jdbcTemplate.queryForObject(qry, new Object[] { laid }, String.class);
		} catch (Exception e) {
			throw new Exception(e);
		}		
		return Status;
	}	
	
	@InitBinder
	public void initBinder(WebDataBinder binder) {
	    binder.setDisallowedFields("laFilesList", "treeList");
	}

	@Override
	public boolean updateLandAcquisition(LandAcquisition obj) throws Exception {
	    boolean flag = false;
	    TransactionDefinition def = new DefaultTransactionDefinition();
	    TransactionStatus status = transactionManager.getTransaction(def);
	    try {
	        NamedParameterJdbcTemplate namedParamJdbcTemplate = new NamedParameterJdbcTemplate(dataSource);

	        // ══════════════════════════════════════
	        // STEP 1 — UPDATE MAIN TABLE
	        // ══════════════════════════════════════
	        String updateQry = "UPDATE la_land_identification SET "
	        	    + "survey_number=:survey_number, special_feature=:special_feature, "
	        	    + "section=:section, district=:district, sub_division=:sub_division, "
	        	    + "village=:village, taluka=:taluka, "
	        	    + "la_sub_category_fk=CAST(NULLIF(:sub_category, '') AS INTEGER), "
	        	    + "chainage_from=CAST(NULLIF(:chainage_from, '') AS REAL), "
	        	    + "chainage_to=CAST(NULLIF(:chainage_to, '') AS REAL), "
	        	    + "area_of_plot=CAST(NULLIF(:area_of_plot, '') AS REAL), "
	        	    + "area_to_be_acquired=CAST(NULLIF(:area_to_be_acquired, '') AS REAL), "
	        	    + "area_acquired=CAST(NULLIF(:area_acquired, '') AS REAL), "
	        	    + "length_to_be_acquired=:length_to_be_acquired, "
	        	    + "length_acquired=:length_acquired, "
	        	    + "width_to_be_acquired=:width_to_be_acquired, "
	        	    + "width_acquired=:width_acquired, "
	        	    + "row_width=:row_width, "
	        	    + "final_handover_date=CAST(NULLIF(:final_handover_date, '') AS DATE), "
	        	    + "issue_id=CAST(NULLIF(:issue_id, '') AS INTEGER), "
	        	    + "category_fk=:type_of_land, land_category=:land_category, "
	        	    + "remarks=:remarks, issues=:issues, "
	        	    + "modified_by=:created_by_user_id_fk, modified_date=CURRENT_TIMESTAMP "
	        	    + "WHERE la_id=:la_id";

	        BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(obj);
	        int count = namedParamJdbcTemplate.update(updateQry, paramSource);

	        if (count > 0) {
	            flag = true;
	            String typeOfLand = obj.getType_of_land();

	            if ("Government".equalsIgnoreCase(typeOfLand)) {
	            	String govUpdate = "UPDATE la_government_land_acquisition SET "
	            		    + "proposal_submission=CAST(NULLIF(:ProposalSubmission_date, '') AS DATE), "
	            		    + "noc=CAST(NULLIF(:NOC_date, '') AS DATE), "
	            		    + "valuation_date=CAST(NULLIF(:valuation_date_govt, '') AS DATE), "
	            		    + "valuation_amount=CAST(NULLIF(:valuation_amount_govt, '') AS DOUBLE PRECISION), "
	            		    + "approval_for_payment=CAST(NULLIF(:Payment_Approval_date, '') AS DATE), "
	            		    + "payment_date=CAST(NULLIF(:Payment_date_govt, '') AS DATE), "
	            		    + "payment_amount=CAST(NULLIF(:Amount_Paid_govt, '') AS DOUBLE PRECISION), "
	            		    + "transfer=CAST(NULLIF(:Transfer_date, '') AS DATE) "
	            		    + "WHERE la_id_fk=:la_id";
	                paramSource = new BeanPropertySqlParameterSource(obj);
	                int govCount = namedParamJdbcTemplate.update(govUpdate, paramSource);

	                if (govCount == 0) {
	                	String govInsert = "INSERT INTO la_government_land_acquisition "
	                		    + "(la_id_fk, proposal_submission, noc, valuation_date, valuation_amount, "
	                		    + "approval_for_payment, payment_date, payment_amount, transfer) "
	                		    + "VALUES (:la_id, "
	                		    + "CAST(NULLIF(:ProposalSubmission_date, '') AS DATE), "
	                		    + "CAST(NULLIF(:NOC_date, '') AS DATE), "
	                		    + "CAST(NULLIF(:valuation_date_govt, '') AS DATE), "
	                		    + "CAST(NULLIF(:valuation_amount_govt, '') AS DOUBLE PRECISION), "
	                		    + "CAST(NULLIF(:Payment_Approval_date, '') AS DATE), "
	                		    + "CAST(NULLIF(:Payment_date_govt, '') AS DATE), "
	                		    + "CAST(NULLIF(:Amount_Paid_govt, '') AS DOUBLE PRECISION), "
	                		    + "CAST(NULLIF(:Transfer_date, '') AS DATE))";
	                    namedParamJdbcTemplate.update(govInsert, paramSource);
	                }

	            } else if ("Forest".equalsIgnoreCase(typeOfLand)) {
	            	String forestUpdate = "UPDATE la_forest_land_acquisition SET "
	            		    + "proposal_submission=CAST(NULLIF(:Proposal_Submission_date, '') AS DATE), "
	            		    + "submission_to_dy_cfo=:STD_date, "
	            		    + "submission_to_ccf=:STC_date, "
	            		    + "submission_to_nodal_officer=:STN_date, "
	            		    + "submission_to_revenue_secretary_mantralaya=:STR_date, "
	            		    + "transfer=CAST(NULLIF(:TR_date, '') AS DATE), "
	            		    + "regional_office_submission=:ROB_date, "
	            		    + "regional_office_approval=:RO_date, "
	            		    + "valuation_by_cfo=:CFO_valuation_date, "
	            		    + "valuation_amount=CAST(NULLIF(:valuation_amount_forest, '') AS DOUBLE PRECISION), "
	            		    + "verification=:verification_date, "
	            		    + "clearance=:Clearance_date, "
	            		    + "payment_date=CAST(NULLIF(:Payment_date_forest, '') AS DATE), "
	            		    + "Payment=:payment_amount_forest, "
	            		    + "Possession=:Possession_date_forest "
	            		    + "WHERE la_id_fk=:la_id";
	                paramSource = new BeanPropertySqlParameterSource(obj);
	                int forestCount = namedParamJdbcTemplate.update(forestUpdate, paramSource);

	                if (forestCount == 0) {
	                	String forestInsert = "INSERT INTO la_forest_land_acquisition "
	                		    + "(la_id_fk, proposal_submission, submission_to_dy_cfo, submission_to_ccf, "
	                		    + "submission_to_nodal_officer, submission_to_revenue_secretary_mantralaya, "
	                		    + "transfer, regional_office_submission, regional_office_approval, "
	                		    + "valuation_by_cfo, valuation_amount, verification, clearance, "
	                		    + "payment_date, Payment, Possession) "
	                		    + "VALUES (:la_id, "
	                		    + "CAST(NULLIF(:Proposal_Submission_date, '') AS DATE), "
	                		    + ":STD_date, :STC_date, "
	                		    + ":STN_date, :STR_date, "
	                		    + "CAST(NULLIF(:TR_date, '') AS DATE), "
	                		    + ":ROB_date, :RO_date, "
	                		    + ":CFO_valuation_date, "
	                		    + "CAST(NULLIF(:valuation_amount_forest, '') AS DOUBLE PRECISION), "
	                		    + ":verification_date, :Clearance_date, "
	                		    + "CAST(NULLIF(:Payment_date_forest, '') AS DATE), "
	                		    + ":payment_amount_forest, :Possession_date_forest)";
	                    namedParamJdbcTemplate.update(forestInsert, paramSource);
	                }

	            } else if ("Private".equalsIgnoreCase(typeOfLand)) {

	                MapSqlParameterSource privateParams = new MapSqlParameterSource();
	                privateParams.addValue("la_id", obj.getLa_id());
	                privateParams.addValue("proposal_submission_private", obj.getProposal_submission_private());
	                privateParams.addValue("date_of_mutation", obj.getDate_of_mutation());
	                privateParams.addValue("date_of_possession_private", obj.getDate_of_possession_private());
	                privateParams.addValue("final_handover_date_private", obj.getFinal_handover_date_private());
	                privateParams.addValue("stage_20a_date", obj.getStage_20a_date());
	                privateParams.addValue("stage_20a_status", obj.getStage_20a_status());
	                privateParams.addValue("stage_20a_remarks", obj.getStage_20a_remarks());
	                privateParams.addValue("stage_20b_date", obj.getStage_20b_date());
	                privateParams.addValue("stage_20b_status", obj.getStage_20b_status());
	                privateParams.addValue("stage_20b_remarks", obj.getStage_20b_remarks());
	                privateParams.addValue("stage_20c_date", obj.getStage_20c_date());
	                privateParams.addValue("stage_20c_status", obj.getStage_20c_status());
	                privateParams.addValue("stage_20c_remarks", obj.getStage_20c_remarks());
	                privateParams.addValue("stage_20d_date", obj.getStage_20d_date());
	                privateParams.addValue("stage_20d_status", obj.getStage_20d_status());
	                privateParams.addValue("stage_20d_remarks", obj.getStage_20d_remarks());
	                privateParams.addValue("stage_20e_date", obj.getStage_20e_date());
	                privateParams.addValue("stage_20e_status", obj.getStage_20e_status());
	                privateParams.addValue("stage_20e_remarks", obj.getStage_20e_remarks());
	                privateParams.addValue("stage_20f_date", obj.getStage_20f_date());
	                privateParams.addValue("stage_20f_status", obj.getStage_20f_status());
	                privateParams.addValue("stage_20f_remarks", obj.getStage_20f_remarks());
	                privateParams.addValue("stage_20h_date", obj.getStage_20h_date());
	                privateParams.addValue("stage_20h_status", obj.getStage_20h_status());
	                privateParams.addValue("stage_20h_remarks", obj.getStage_20h_remarks());
	                privateParams.addValue("private_act_type", obj.getPrivate_act_type());

	                privateParams.addValue("stage_11_date", obj.getStage_11_date());
	                privateParams.addValue("stage_11_status", obj.getStage_11_status());
	                privateParams.addValue("stage_11_remarks", obj.getStage_11_remarks());
	                privateParams.addValue("stage_15_date", obj.getStage_15_date());
	                privateParams.addValue("stage_15_status", obj.getStage_15_status());
	                privateParams.addValue("stage_15_remarks", obj.getStage_15_remarks());
	                privateParams.addValue("stage_19_date", obj.getStage_19_date());
	                privateParams.addValue("stage_19_status", obj.getStage_19_status());
	                privateParams.addValue("stage_19_remarks", obj.getStage_19_remarks());
	                privateParams.addValue("stage_21_date", obj.getStage_21_date());
	                privateParams.addValue("stage_21_status", obj.getStage_21_status());
	                privateParams.addValue("stage_21_remarks", obj.getStage_21_remarks());
	                privateParams.addValue("stage_23_date", obj.getStage_23_date());
	                privateParams.addValue("stage_23_status", obj.getStage_23_status());
	                privateParams.addValue("stage_23_remarks", obj.getStage_23_remarks());
	                privateParams.addValue("stage_25_date", obj.getStage_25_date());
	                privateParams.addValue("stage_25_status", obj.getStage_25_status());
	                privateParams.addValue("stage_25_remarks", obj.getStage_25_remarks());
	                privateParams.addValue("jm_fee_letter_received_date", obj.getJm_fee_letter_received_date());
	                privateParams.addValue("jm_fee_paid_date", obj.getJm_fee_paid_date());
	                privateParams.addValue("jm_start_date", obj.getJm_start_date());
	                privateParams.addValue("jm_completion_date", obj.getJm_completion_date());
	                privateParams.addValue("jm_sheet_date_to_sdo", obj.getJm_sheet_date_to_sdo());
	                privateParams.addValue("jm_remarks", obj.getJm_remarks());
	                privateParams.addValue("jm_approval", obj.getJm_approval());
	                privateParams.addValue("structure_survey", obj.getStructure_survey());
	                privateParams.addValue("structure_valuation", obj.getStructure_valuation());
	                privateParams.addValue("Structure_Valuation_Status", obj.getStructure_Valuation_Status());
	                privateParams.addValue("borewell_survey", obj.getBorewell_survey());
	                privateParams.addValue("borewell_valuation", obj.getBorewell_valuation());
	                privateParams.addValue("Borewell_Valuation_Status", obj.getBorewell_Valuation_Status());
	                privateParams.addValue("date_of_rfp_to_adtp", obj.getDate_of_rfp_to_adtp());
	                privateParams.addValue("date_of_rate_fixation_of_land", obj.getDate_of_rate_fixation_of_land());
	                privateParams.addValue("CALA_Demand_For_Payment_date", obj.getCALA_Demand_For_Payment_date());
	                privateParams.addValue("date_of_approval_for_payment", obj.getDate_of_approval_for_payment());
	                privateParams.addValue("valuation_remarks", obj.getValuation_remarks());
	                privateParams.addValue("valuation_issues", obj.getValuation_issues());
	                privateParams.addValue("name_of_the_owner", obj.getName_of_the_owner());
	                privateParams.addValue("unit_land_rate", obj.getUnit_land_rate());
	                privateParams.addValue("unit_rate_of_trees", toDouble(obj.getTotal_unit_rate_of_trees()));
	                privateParams.addValue("structure_compensation", toDouble(obj.getStructure_compensation()));
	                privateParams.addValue("borewell_compensation", toDouble(obj.getBorewell_compensation()));
	                privateParams.addValue("land_compensation", toDouble(obj.getLand_compensation()));
	                privateParams.addValue("land_interest", toDouble(obj.getLand_interest()));
	                privateParams.addValue("interest", toDouble(obj.getInterest()));
	                privateParams.addValue("multiplier", obj.getMultiplier());
	                privateParams.addValue("combined_compensation", obj.getCombined_compensation());
	                privateParams.addValue("solatium", toDouble(obj.getSolatium()));
	                privateParams.addValue("total_compensation", toDouble(obj.getTotal_compensation()));
	                privateParams.addValue("rt_valuation_date", obj.getRt_valuation_date());
	                privateParams.addValue("co_valuation_date", obj.getCo_valuation_date());
	                privateParams.addValue("lg_valuation_date", obj.getLg_valuation_date());
	                privateParams.addValue("trees_compensation", toDouble(obj.getTotal_trees_compensation()));
	                privateParams.addValue("compensation_remarks", obj.getCompensation_remarks());

	                String privateUpdate = "UPDATE la_private_land_acquisition SET "
                		+ "proposal_submission=CAST(NULLIF(:proposal_submission_private, '') AS DATE), "
                		+ "date_of_mutation=CAST(NULLIF(:date_of_mutation, '') AS DATE), "
                		+ "date_of_possession=CAST(NULLIF(:date_of_possession_private, '') AS DATE), "
                		+ "final_handover_date=CAST(NULLIF(:final_handover_date_private, '') AS DATE), "
                		+ "private_act_type=:private_act_type, "
                		+ "stage_20a_date=CAST(NULLIF(:stage_20a_date, '') AS DATE), stage_20a_status=:stage_20a_status, stage_20a_remarks=:stage_20a_remarks, "
	                    + "stage_20b_date=CAST(NULLIF(:stage_20b_date, '') AS DATE), stage_20b_status=:stage_20b_status, stage_20b_remarks=:stage_20b_remarks, "
	                    + "stage_20c_date=CAST(NULLIF(:stage_20c_date, '') AS DATE), stage_20c_status=:stage_20c_status, stage_20c_remarks=:stage_20c_remarks, "
	                    + "stage_20d_date=CAST(NULLIF(:stage_20d_date, '') AS DATE), stage_20d_status=:stage_20d_status, stage_20d_remarks=:stage_20d_remarks, "
	                    + "stage_20e_date=CAST(NULLIF(:stage_20e_date, '') AS DATE), stage_20e_status=:stage_20e_status, stage_20e_remarks=:stage_20e_remarks, "
	                    + "stage_20f_date=CAST(NULLIF(:stage_20f_date, '') AS DATE), stage_20f_status=:stage_20f_status, stage_20f_remarks=:stage_20f_remarks, "
	                    + "stage_20h_date=CAST(NULLIF(:stage_20h_date, '') AS DATE), stage_20h_status=:stage_20h_status, stage_20h_remarks=:stage_20h_remarks, "
	                    + "stage_11_date=CAST(NULLIF(:stage_11_date, '') AS DATE), stage_11_status=:stage_11_status, stage_11_remarks=:stage_11_remarks, "
	                    + "stage_15_date=CAST(NULLIF(:stage_15_date, '') AS DATE), stage_15_status=:stage_15_status, stage_15_remarks=:stage_15_remarks, "
	                    + "stage_19_date=CAST(NULLIF(:stage_19_date, '') AS DATE), stage_19_status=:stage_19_status, stage_19_remarks=:stage_19_remarks, "
	                    + "stage_21_date=CAST(NULLIF(:stage_21_date, '') AS DATE), stage_21_status=:stage_21_status, stage_21_remarks=:stage_21_remarks, "
	                    + "stage_23_date=CAST(NULLIF(:stage_23_date, '') AS DATE), stage_23_status=:stage_23_status, stage_23_remarks=:stage_23_remarks, "
	                    + "stage_25_date=CAST(NULLIF(:stage_25_date, '') AS DATE), stage_25_status=:stage_25_status, stage_25_remarks=:stage_25_remarks, "
	                    + "jm_fee_letter_received_date=CAST(NULLIF(:jm_fee_letter_received_date, '') AS DATE), "
	                    + "jm_fee_paid_date=CAST(NULLIF(:jm_fee_paid_date, '') AS DATE), "
	                    + "jm_start_date=CAST(NULLIF(:jm_start_date, '') AS DATE), "
	                    + "jm_completion_date=CAST(NULLIF(:jm_completion_date, '') AS DATE), "
	                    + "jm_sheet_date_to_cala=CAST(NULLIF(:jm_sheet_date_to_sdo, '') AS DATE), "
	                    + "jm_remarks=:jm_remarks, "
	                    + "jm_approval=:jm_approval, "
	                    + "structure_survey=CAST(NULLIF(:structure_survey, '') AS DATE), "
	                    + "structure_valuation=CAST(NULLIF(:structure_valuation, '') AS DATE), "
	                    + "structure_valuation_status=:Structure_Valuation_Status, "
	                    + "borewell_survey=CAST(NULLIF(:borewell_survey, '') AS DATE), "
	                    + "borewell_valuation=CAST(NULLIF(:borewell_valuation, '') AS DATE), "
	                    + "borewell_valuation_status=:Borewell_Valuation_Status, "
	                    + "rfp_to_adtp=CAST(NULLIF(:date_of_rfp_to_adtp, '') AS DATE), "
	                    + "date_of_rate_fixation_of_land=CAST(NULLIF(:date_of_rate_fixation_of_land, '') AS DATE), "
	                    + "cala_demand_for_payment=CAST(NULLIF(:CALA_Demand_For_Payment_date, '') AS DATE), "
	                    + "date_of_payment_approval=CAST(NULLIF(:date_of_approval_for_payment, '') AS DATE), "
	                    + "valuation_remarks=:valuation_remarks, "
	                    + "valuation_issues=:valuation_issues, "
	                    + "name_of_the_owner=:name_of_the_owner, "
	                    + "unit_land_rate=:unit_land_rate, "
	                    + "unit_rate_of_trees=:unit_rate_of_trees, "
	                    + "structure_compensation=:structure_compensation, "
	                    + "borewell_compensation=:borewell_compensation, "
	                    + "land_compensation=:land_compensation, "
	                    + "land_interest=:land_interest, "
	                    + "interest=:interest, "
	                    + "multiplier=:multiplier, "
	                    + "combined_compensation=:combined_compensation, "
	                    + "solatium=:solatium, "
	                    + "total_compensation=:total_compensation, "
	                    + "registration=CAST(NULLIF(:rt_valuation_date, '') AS DATE), "
	                    + "consent_from_owner=CAST(NULLIF(:co_valuation_date, '') AS DATE), "
	                    + "legal_search_report=CAST(NULLIF(:lg_valuation_date, '') AS DATE), "
	                    + "trees_compensation=:trees_compensation, "
	                    + "compensation_remarks=:compensation_remarks "
	                    + "WHERE la_id_fk=:la_id";

	                int privateCount = namedParamJdbcTemplate.update(privateUpdate, privateParams);

	                Integer privateLandId = null;
	                try {
	                    privateLandId = jdbcTemplate.queryForObject(
	                        "SELECT id FROM la_private_land_acquisition WHERE la_id_fk=?",
	                        new Object[]{obj.getLa_id()}, Integer.class);
	                } catch (Exception e) {
	                    privateLandId = null;
	                }

	                if (privateCount == 0 || privateLandId == null) {
	                    // INSERT path
	                    String privateInsert = "INSERT INTO la_private_land_acquisition "
	                        + "(la_id_fk, proposal_submission, date_of_mutation, date_of_possession, "
	                        + "final_handover_date, "
	                        + "stage_20a_date, stage_20a_status, stage_20a_remarks, "
	                        + "stage_20b_date, stage_20b_status, stage_20b_remarks, "
	                        + "stage_20c_date, stage_20c_status, stage_20c_remarks, "
	                        + "stage_20d_date, stage_20d_status, stage_20d_remarks, "
	                        + "stage_20e_date, stage_20e_status, stage_20e_remarks, "
	                        + "stage_20f_date, stage_20f_status, stage_20f_remarks, "
	                        + "stage_20h_date, stage_20h_status, stage_20h_remarks, "
	                        + "jm_fee_letter_received_date, jm_fee_paid_date, jm_start_date, "
	                        + "jm_completion_date, jm_sheet_date_to_cala, jm_remarks, jm_approval, "
	                        + "structure_survey, structure_valuation, structure_valuation_status, "
	                        + "borewell_survey, borewell_valuation, borewell_valuation_status, "
	                        + "rfp_to_adtp, date_of_rate_fixation_of_land, "
	                        + "cala_demand_for_payment, date_of_payment_approval, "
	                        + "valuation_remarks, valuation_issues, "
	                        + "name_of_the_owner, unit_land_rate, unit_rate_of_trees, "
	                        + "structure_compensation, borewell_compensation, land_compensation, "
	                        + "land_interest, interest, multiplier, "
	                        + "combined_compensation, solatium, total_compensation, "
	                        + "registration, consent_from_owner, legal_search_report, trees_compensation, "
	                        + "compensation_remarks) "
	                        + "VALUES "
	                        + "(:la_id, :proposal_submission_private, :date_of_mutation, "
	                        + ":date_of_possession_private, :final_handover_date_private, "
	                        + ":stage_20a_date, :stage_20a_status, :stage_20a_remarks, "
	                        + ":stage_20b_date, :stage_20b_status, :stage_20b_remarks, "
	                        + ":stage_20c_date, :stage_20c_status, :stage_20c_remarks, "
	                        + ":stage_20d_date, :stage_20d_status, :stage_20d_remarks, "
	                        + ":stage_20e_date, :stage_20e_status, :stage_20e_remarks, "
	                        + ":stage_20f_date, :stage_20f_status, :stage_20f_remarks, "
	                        + ":stage_20h_date, :stage_20h_status, :stage_20h_remarks, "
	                        + ":JMFL_valuation_date, :JMFee_valuation_date, :JMS_valuation_date, "
	                        + ":JMC_valuation_date, :JMCA_valuation_date, :JM_Remarks, :JM_Approval, "
	                        + ":SS_valuation_date, :SV_Structure_Valuation_date, :Structure_Valuation_Status, "
	                        + ":BSvaluation_date, :BVvaluation_date, :Borewell_Valuation_Status, "
	                        + ":RFP_to_ADTP_date, :DT_valuation_date, "
	                        + ":CALA_Demand_For_Payment_date, :DAP_valuation_date, "
	                        + ":valuation_remarks, :valuation_issues, "
	                        + ":name_of_the_owner, :unit_land_rate, :unit_rate_of_trees, "
	                        + ":structure_compensation, :borewell_compensation, :land_compensation, "
	                        + ":land_interest, :interest, :multiplier, "
	                        + ":combined_compensation, :solatium, :total_compensation, "
	                        + ":rt_valuation_date, :co_valuation_date, :lg_valuation_date, "
	                        + ":trees_compensation, :compensation_remarks)";

	                    KeyHolder keyHolder = new GeneratedKeyHolder();
	                    namedParamJdbcTemplate.update(privateInsert, privateParams, keyHolder, new String[]{"id"});
	                    Number generatedId = keyHolder.getKey();
	                    privateLandId = (generatedId != null) ? generatedId.intValue() : null;
	                }

	                // ── Update/Insert tree rows: delete old, insert new ──
	                if (privateLandId != null) {
	                    jdbcTemplate.update("DELETE FROM private_land_trees WHERE private_land_fk=?", privateLandId);

	                    if (obj.getTree_type() != null && obj.getTree_type().length > 0) {
	                    	String treeQry = "INSERT INTO private_land_trees "
	                    		    + "(private_land_fk, tree_type, tree_survey, tree_valuation, "
	                    		    + "no_of_trees, tree_valuation_status, unit_rate_of_trees, trees_compensation) "
	                    		    + "VALUES (?,?,CAST(NULLIF(?, '') AS DATE),CAST(NULLIF(?, '') AS DATE),?,?,?,?)";

	                        for (int i = 0; i < obj.getTree_type().length; i++) {
	                            String treeSurveyDate = null;
	                            String treeValDate = null;
	                            if (obj.getTree_survey_date() != null && i < obj.getTree_survey_date().length)
	                                treeSurveyDate = parseTreeDate(obj.getTree_survey_date()[i]);
	                            if (obj.getTree_valuation_date() != null && i < obj.getTree_valuation_date().length)
	                                treeValDate = parseTreeDate(obj.getTree_valuation_date()[i]);

	                            jdbcTemplate.update(treeQry,
	                                privateLandId,
	                                obj.getTree_type()[i],
	                                treeSurveyDate,
	                                treeValDate,
	                                obj.getNo_of_trees() != null && i < obj.getNo_of_trees().length ? obj.getNo_of_trees()[i] : null,
	                                obj.getTree_valuation_status() != null && i < obj.getTree_valuation_status().length ? obj.getTree_valuation_status()[i] : null,
	                                obj.getUnit_rate_of_trees() != null && i < obj.getUnit_rate_of_trees().length ? toDouble(obj.getUnit_rate_of_trees()[i]) : null,
	                                obj.getTrees_compensation() != null && i < obj.getTrees_compensation().length ? toDouble(obj.getTrees_compensation()[i]) : null
	                            );
	                        }
	                    }
	                }
	            }

	            // ── Files (existing logic stays the same) ──
	            String deleteFilesQry = "DELETE FROM la_files WHERE la_id_fk = :la_id";
	            paramSource = new BeanPropertySqlParameterSource(obj);
	            namedParamJdbcTemplate.update(deleteFilesQry, paramSource);

	            String insert_qry = "INSERT INTO la_files (la_id_fk, la_file_type_fk, name, attachment) "
	                + "VALUES (:la_id, :la_file_type_fk, :name, :attachment)";

	            int arraySize = 0;
	            if (!StringUtils.isEmpty(obj.getLaFileNames()) && obj.getLaFileNames().length > 0) {
	                obj.setLaFileNames(CommonMethods.replaceEmptyByNullInSringArray(obj.getLaFileNames()));
	                if (arraySize < obj.getLaFileNames().length) arraySize = obj.getLaFileNames().length;
	            }
	            if (!StringUtils.isEmpty(obj.getLa_file_typess()) && obj.getLa_file_typess().length > 0) {
	                obj.setLa_file_typess(CommonMethods.replaceEmptyByNullInSringArray(obj.getLa_file_typess()));
	                if (arraySize < obj.getLa_file_typess().length) arraySize = obj.getLa_file_typess().length;
	            }
	            if (!StringUtils.isEmpty(obj.getLaDocumentNames()) && obj.getLaDocumentNames().length > 0) {
	                obj.setLaDocumentNames(CommonMethods.replaceEmptyByNullInSringArray(obj.getLaDocumentNames()));
	                if (arraySize < obj.getLaDocumentNames().length) arraySize = obj.getLaDocumentNames().length;
	            }

	            for (int f = 0; f < arraySize; f++) {
	                if ((!StringUtils.isEmpty(obj.getLaFiles()) && null != obj.getLaFiles()[f] && !obj.getLaFiles()[f].isEmpty())
	                    || (!StringUtils.isEmpty(obj.getLaDocumentFileNames()) && !StringUtils.isEmpty(obj.getLaDocumentFileNames()[f]))) {
	                    String saveDirectory = CommonConstants.LAND_ACQUISITION_FILE_SAVING_PATH;
	                    String fileName = null;
	                    MultipartFile multipartFile = obj.getLaFiles()[f];
	                    if (null != multipartFile && !multipartFile.isEmpty()) {
	                        fileName = multipartFile.getOriginalFilename();
	                    } else {
	                        fileName = obj.getLaDocumentFileNames()[f];
	                    }
	                    FileUploads.singleFileSaving(multipartFile, saveDirectory, fileName);
	                    obj.setAttachment(fileName);

	                    LandAcquisition fileObj = new LandAcquisition();
	                    fileObj.setLa_id(obj.getLa_id());
	                    fileObj.setLa_file_type_fk(obj.getLa_file_typess()[f]);
	                    fileObj.setName(obj.getLaDocumentNames()[f]);
	                    fileObj.setAttachment(fileName);
	                    paramSource = new BeanPropertySqlParameterSource(fileObj);
	                    namedParamJdbcTemplate.update(insert_qry, paramSource);
	                }
	            }

	            FormHistory formHistory = new FormHistory();
	            formHistory.setCreated_by_user_id_fk(obj.getCreated_by_user_id_fk());
	            formHistory.setUser(obj.getDesignation() + " - " + obj.getUser_name());
	            formHistory.setModule_name_fk("Land Acquisition");
	            formHistory.setForm_name("Update Land Acquisition");
	            formHistory.setForm_action_type("Update");
	            formHistory.setForm_details("Land Acquisition " + obj.getLa_id() + " Updated");
	            formHistory.setProject_id_fk(obj.getProject_id_fk());
	            formsHistoryDao.saveFormHistory(formHistory);
	        }

	        transactionManager.commit(status);

	    } catch (Exception e) {
	        transactionManager.rollback(status);
	        e.printStackTrace();
	        throw new Exception(e);
	    }
	    return flag;
	}

	private String parseTreeDate(String dateStr) {
	    if (dateStr == null || dateStr.trim().isEmpty()) return null;
	    try {
	        dateStr = dateStr.trim();
	        // Already ISO format (yyyy-MM-dd) — native HTML5 date input — use as-is
	        if (dateStr.matches("\\d{4}-\\d{2}-\\d{2}")) {
	            return dateStr;
	        }
	        // Legacy dd-MM-yyyy format — convert to yyyy-MM-dd
	        String[] parts = dateStr.split("-");
	        if (parts.length == 3 && parts[0].length() <= 2) {
	            return parts[2] + "-" + parts[1] + "-" + parts[0];
	        }
	        return null;
	    } catch (Exception e) {
	        System.out.println("parseTreeDate failed for: " + dateStr);
	        return null;
	    }
	}

	@Override
	public List<LandAcquisition> getLandAcquisitionStatusList(LandAcquisition obj) throws Exception {
		List<LandAcquisition> objsList = null;
		try {
			String qry = "SELECT la_land_status_fk from la_land_identification li " + 
					 "left join land_executives le on li.project_id_fk = le.project_id_fk  "+
					"left join project p on li.project_id_fk = p.project_id "
					+"left join la_sub_category sc on li.la_sub_category_fk = sc.id "
					+"left join la_category c on sc.la_category_fk = c.la_category "+
					"where li.la_land_status_fk is not null and li.la_land_status_fk <> '' ";
			
			int arrSize = 0;
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getLa_land_status_fk())) {
				qry = qry + " and la_land_status_fk = ? ";
				arrSize++;
			}	
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				qry = qry + " and li.project_id_fk = ? ";
				arrSize++;
			}	
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getVillage())) {
				qry = qry + " and village = ? ";
				arrSize++;
			}	
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getType_of_land())) {
				qry = qry + " and la_category = ? ";
				arrSize++;
			}	
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getSub_category_of_land())) {
				qry = qry + " and la_sub_category = ? ";
				arrSize++;
			}	
			if(!StringUtils.isEmpty(obj) &&  !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
				qry = qry + " and le.executive_user_id_fk = ? ";
				arrSize++;
			}
			qry = qry + " GROUP BY la_land_status_fk ";
			Object[] pValues = new Object[arrSize];
			
			int i = 0;
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getLa_land_status_fk())) {
				pValues[i++] = obj.getLa_land_status_fk();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				pValues[i++] = obj.getProject_id_fk();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getVillage())) {
				pValues[i++] = obj.getVillage();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getType_of_land())) {
				pValues[i++] = obj.getType_of_land();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getSub_category_of_land())) {
				pValues[i++] = obj.getSub_category_of_land();
			}
			if(!StringUtils.isEmpty(obj) &&  !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
				pValues[i++] = obj.getUser_id();
			}
		    objsList = jdbcTemplate.query( qry,pValues, new BeanPropertyRowMapper<LandAcquisition>(LandAcquisition.class));
		}catch(Exception e){ 
			throw new Exception(e);
		}
		return objsList;
	}

	@Override
	public List<LandAcquisition> getUnitsList() throws Exception {
		List<LandAcquisition> objsList = null;
		try {
			String qry = "select id, unit, value from money_unit";			
			objsList = jdbcTemplate.query( qry, new BeanPropertyRowMapper<LandAcquisition>(LandAcquisition.class));			
		}catch(Exception e){ 
			throw new Exception(e);
		}
		return objsList;
	}

	@Override
	public List<LandAcquisition> getLaFileType() throws Exception {
		List<LandAcquisition> objsList = null;
		try {
			String qry = "select la_file_type from la_file_type ";			
			objsList = jdbcTemplate.query( qry, new BeanPropertyRowMapper<LandAcquisition>(LandAcquisition.class));			
		}catch(Exception e){ 
			throw new Exception(e);
		}
		return objsList;
	}
	
	private int checkWorkinLA(String project_id_fk,String userId) throws Exception {
		int Count=0;
		try {
			String qry = "SELECT count(*) AS count FROM land_executives WHERE project_id_fk=? and executive_user_id_fk=?";
			Count = (int) jdbcTemplate.queryForObject(qry, new Object[] { project_id_fk,userId }, int.class);
		} catch (Exception e) {
			throw new Exception(e);
		}		
		return Count;
	}	
	
	private String getProjectName(String work_id) throws Exception {
		String workname="";
		try {
			String qry = "SELECT project_name FROM project WHERE project_id=?";
			workname = (String) jdbcTemplate.queryForObject(qry, new Object[] { work_id }, String.class);
		} catch (Exception e) {
			throw new Exception(e);
		}		
		return workname;
	}
	
	private String safeGet(String[] arr, int index) {
	    return (arr != null && arr.length > index) ? arr[index] : "0"; // default "0" to avoid NumberFormatException
	}
	
	private double safeDoubleParse(String value) {
	    if (value != null && !value.trim().isEmpty()) {
	        try {
	            return Double.parseDouble(value.trim());
	        } catch (NumberFormatException e) {
	            System.out.println("Invalid number format: " + value);
	        }
	    }
	    return 0.0; // default if null/empty/invalid
	}	

	@Override
	public String[] uploadLAData(List<LandAcquisition> lasList, LandAcquisition la) throws Exception {
		boolean flag = false;
		String errMsg = null;
		int count = 0,row =2,sheet = 2,subRow = 3;
		int sheet1 =2,sheet2=2,sheet3=2,sheet4=2,sheet5=2,sheet6=2;
		TransactionDefinition def = new DefaultTransactionDefinition();
		TransactionStatus status = transactionManager.getTransaction(def);
		try {
			NamedParameterJdbcTemplate namedParamJdbcTemplate = new NamedParameterJdbcTemplate(dataSource);
			
			String insertQry = "INSERT INTO la_land_identification"
					+ "( la_id, project_id_fk, survey_number, village_id, la_sub_category_fk, village, taluka, dy_slr, sdo, collector, proposal_submission_date_to_collector,"
					+ "area_of_plot, jm_fee_amount, chainage_from, chainage_to, jm_fee_letter_received_date, jm_fee_paid_date, jm_start_date, jm_completion_date, "
					+ "jm_sheet_date_to_sdo, jm_remarks, jm_approval, issues, jm_fee_amount_units,special_feature,"
					+ "area_acquired,private_land_process,la_land_status_fk,category_fk,area_to_be_acquired,remarks,latitude,longitude)"
					+ "VALUES"
					+ "(:la_id, :project_id_fk, :survey_number, :village_id, :la_sub_category_fk, :village, :taluka, :dy_slr, :sdo, :collector, :proposal_submission_date_to_collector, "
					+ ":area_of_plot, :jm_fee_amount, :chainage_from, :chainage_to, :jm_fee_letter_received_date, :jm_fee_paid_date, :jm_start_date, :jm_completion_date, "
					+ ":jm_sheet_date_to_sdo, :jm_remarks, :jm_approval, :issues, :jm_fee_amount_units , :special_feature, :area_acquired, :private_land_process, "
					+ ":la_land_status_fk, :category_fk, :area_to_be_acquired, :remarks,:latitude,:longitude)";
			
			String updatetQry = "UPDATE la_land_identification SET "
					+ "survey_number= :survey_number, village_id= :village_id,la_sub_category_fk= :la_sub_category_fk, village= :village, taluka= :taluka, dy_slr= :dy_slr, sdo= :sdo, collector= :collector, proposal_submission_date_to_collector= :proposal_submission_date_to_collector,"
					+ "area_of_plot= :area_of_plot, jm_fee_amount = :jm_fee_amount, chainage_from= :chainage_from, chainage_to= :chainage_to, jm_fee_letter_received_date= :jm_fee_letter_received_date, jm_fee_paid_date= :jm_fee_paid_date, jm_start_date= :jm_start_date, jm_completion_date= :jm_completion_date, "
					+ "jm_sheet_date_to_sdo= :jm_sheet_date_to_sdo, jm_remarks= :jm_remarks, jm_approval= :jm_approval, issues= :issues,  jm_fee_amount_units= :jm_fee_amount_units,"
					+ "la_land_status_fk= :la_land_status_fk, special_feature= :special_feature,private_land_process= :private_land_process,area_acquired= :area_acquired,"
					+ "category_fk= :category_fk,area_to_be_acquired= :area_to_be_acquired,remarks= :remarks,modified_by=:created_by_user_id_fk,modified_date=CURRENT_TIMESTAMP,latitude=:latitude,longitude=:longitude    "
					+ "where la_id= :la_id ";
		//	int rNo = 0;
			for (LandAcquisition obj : lasList) {
				
				if (obj == null || obj.getProject_id_fk() == null) {
			        continue; 
			    }
			
				if(!StringUtils.isEmpty(obj.getJm_approval()))
				{
					if(obj.getJm_approval().compareTo("Accept")==0)
					{
						obj.setJm_approval("Accept");
					}
					else if(obj.getJm_approval().compareTo("Reject")==0)
					{
						obj.setJm_approval("Reject");
					}	
				}
				
				
				double r1 = safeDoubleParse(obj.getChainage_from());
				double r2 = safeDoubleParse(obj.getChainage_to());
				
				double c1=(r1+r2)/2;
				
				if (obj != null && obj.getProject_id_fk() != null) {
				    String checkWorkID = obj.getProject_id_fk();

				    if (checkWorkID.indexOf("-") != -1) {
				        // If '-' exists, split and update project_id_fk
				        String[] workidval = checkWorkID.split("-");
				        if (workidval.length > 0) {
				            obj.setProject_id_fk(workidval[0]);
				        }
				    }
				    // else do nothing if '-' not present
				} else {
				    // Optionally handle null obj or null project_id_fk
				    System.out.println("Warning: LandAcquisition object or project_id_fk is null");
				}

				
				List<LandAcquisition> getChainageCoordinates = getCoordinates(obj);
				
				String[] splitChainage2 = new String[0];
				String[] splitLatitude2 = new String[0];
				String[] splitLongitude2 = new String[0];
				
				if (getChainageCoordinates != null && !getChainageCoordinates.isEmpty()) {
				    LandAcquisition first = getChainageCoordinates.get(0);

				    // Chainage
				    String chainageFrom = first.getChainage_from();
				    if (chainageFrom != null && !chainageFrom.isEmpty()) {
				        splitChainage2 = chainageFrom.split(",");
				    }

				    // Latitude
				    String splitLatitude = first.getLatitude();
				    if (splitLatitude != null && !splitLatitude.isEmpty()) {
				        splitLatitude2 = splitLatitude.split(",");
				    }

				    // Longitude
				    String splitLongitude = first.getLongitude();
				    if (splitLongitude != null && !splitLongitude.isEmpty()) {
				        splitLongitude2 = splitLongitude.split(",");
				    }
				}
                    	
            	
            	
				String a1 = safeGet(splitChainage2, 0);
				String b1 = safeGet(splitChainage2, 1);

				String x1 = safeGet(splitLatitude2, 0);
				String x2 = safeGet(splitLatitude2, 1);

				String y1 = safeGet(splitLongitude2, 0);
				String y2 = safeGet(splitLongitude2, 1);

				// --- Safe calculations ---
				double x3 = 0;
				double y3 = 0;

				try {
				    double a1d = Double.parseDouble(a1);
				    double b1d = Double.parseDouble(b1);
				    double x1d = Double.parseDouble(x1);
				    double x2d = Double.parseDouble(x2);
				    double y1d = Double.parseDouble(y1);
				    double y2d = Double.parseDouble(y2);

				    if (b1d != a1d) { // avoid division by zero
				        x3 = x2d + (((c1 - b1d) / (b1d - a1d)) * (x2d - x1d));
				        y3 = y2d + (((c1 - b1d) / (b1d - a1d)) * (y2d - y1d));
				    }
				} catch (NumberFormatException e) {
				    // Log warning if values are not numbers
				    System.out.println("Invalid numeric values in latitude/longitude/chainage: " + e.getMessage());
				}

				// --- Save values back ---
				obj.setLatitude(String.valueOf(x3));
				obj.setLongitude(String.valueOf(y3));
				

				if(obj.getLa_land_status_fk().compareTo("Acquired")==0)
				{
					
					obj.setJm_approval("Accept");
					obj.setArea_acquired(obj.getArea_to_be_acquired());
				}
				else
				{

					obj.setArea_acquired(obj.getArea_acquired());
				}					
				
				
				String table_name = "la_land_identification";
				String la_id = checkLAIdMethod(obj,table_name);
				String sub_category_no = getSubCategoryNo(obj);
				obj.setLa_sub_category_fk(sub_category_no);
				row++;sheet = 1;
				if(!StringUtils.isEmpty(obj.getLa_id())) {
					obj.setLa_id(la_id);
					//System.out.println(rNo++);
					if(!StringUtils.isEmpty(obj) &&  !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
						if(checkWorkinLA(obj.getProject_id_fk(),obj.getCreated_by_user_id_fk())>0)
						{
							SqlParameterSource paramSource = new BeanPropertySqlParameterSource(obj);
						    count = namedParamJdbcTemplate.update(updatetQry, paramSource);						
						}
					}					
					else
					{
						//SqlParameterSource paramSource = new BeanPropertySqlParameterSource(obj);
					    //count = namedParamJdbcTemplate.update(updatetQry, paramSource);
						String checkQuery = "SELECT COUNT(1) FROM la_land_identification WHERE la_id = :la_id";
						SqlParameterSource paramSource = new BeanPropertySqlParameterSource(obj);

						int exists = namedParamJdbcTemplate.queryForObject(checkQuery, paramSource, Integer.class);

						if (exists > 0) {
						    // Update if record exists
						    count = namedParamJdbcTemplate.update(updatetQry, paramSource);
						} else {
						    // Insert if record does not exist
						    count = namedParamJdbcTemplate.update(insertQry, paramSource);
						}						
					}
				}else {
					obj.setLa_id(getAutoGeneratedLAId(obj));
					if(!StringUtils.isEmpty(obj) &&  !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
						if(checkWorkinLA(obj.getProject_id_fk(),obj.getCreated_by_user_id_fk())>0)
						{
							SqlParameterSource paramSource = new BeanPropertySqlParameterSource(obj);
						    count = namedParamJdbcTemplate.update(insertQry, paramSource);						
						}
					}					
					else
					{
						SqlParameterSource paramSource = new BeanPropertySqlParameterSource(obj);
					    count = namedParamJdbcTemplate.update(insertQry, paramSource);
					}
				}
				if(!StringUtils.isEmpty(obj.getPrivateIRAList())) {
					subRow = sheet1;
					String  privateInsertQry = "INSERT INTO la_private_ira "
							+ " (la_id_fk, collector, submission_of_proposal_to_GM, approval_of_GM, draft_letter_to_con_for_approval_rp, date_of_approval_of_construction_rp, date_of_uploading_of_gazette_notification_rp, "
							+ "publication_in_gazette_rp, date_of_proposal_to_DC_for_nomination, date_of_nomination_of_competenta_authority, draft_letter_to_con_for_approval_ca, date_of_approval_of_construction_ca, "
							+ "date_of_uploading_of_gazette_notification_ca, publication_in_gazette_ca, date_of_submission_of_draft_notification_to_CALA, approval_of_CALA_20a, draft_letter_to_con_for_approval_20a,"
							+ " date_of_approval_of_construction_20a, date_of_uploading_of_gazette_notification_20a, publication_in_gazette_20a, publication_in_2_local_news_papers_20a, pasting_of_notification_in_villages_20a,"
							+ " receipt_of_grievances, disposal_of_grievances, date_of_submission_of_draft_notification_to_CALA_20e, approval_of_CALA_20e, draft_letter_to_con_for_approval_20e, date_of_approval_of_construction_20e, "
							+ "date_of_uploading_of_gazette_notification_20e, publication_in_gazette_20e, publication_of_notice_in_2_local_news_papers_20e, date_of_submission_of_draft_notification_to_CALA_20f, approval_of_CALA_20f,"
							+ " draft_letter_to_con_for_approval_20f, date_of_approval_of_construction_20f, date_of_uploading_of_gazette_notification_20f, publication_in_gazette_20f, publication_of_notice_in_2_local_news_papers_20f)"
							+ "VALUES"
							+ "(:la_id, :private_ira_collector, :submission_of_proposal_to_GM, :approval_of_GM, :draft_letter_to_con_for_approval_rp, :date_of_approval_of_construction_rp, :date_of_uploading_of_gazette_notification_rp,"
							+ ":publication_in_gazette_rp, :date_of_proposal_to_DC_for_nomination, :date_of_nomination_of_competenta_authority, :draft_letter_to_con_for_approval_ca, :date_of_approval_of_construction_ca,"
							+ " :date_of_uploading_of_gazette_notification_ca, :publication_in_gazette_ca, :date_of_submission_of_draft_notification_to_CALA, :approval_of_CALA_20a, :draft_letter_to_con_for_approval_20a,"
							+ "	:date_of_approval_of_construction_20a, :date_of_uploading_of_gazette_notification_20a, :publication_in_gazette_20a, :publication_in_2_local_news_papers_20a, :pasting_of_notification_in_villages_20a,"
							+ " :receipt_of_grievances, :disposal_of_grievances, :date_of_submission_of_draft_notification_to_CALA_20e, :approval_of_CALA_20e, :draft_letter_to_con_for_approval_20e, :date_of_approval_of_construction_20e,"
							+ " :date_of_uploading_of_gazette_notification_20e, :publication_in_gazette_20e, :publication_of_notice_in_2_local_news_papers_20e, :date_of_submission_of_draft_notification_to_CALA_20f, :approval_of_CALA_20f, :draft_letter_to_con_for_approval_20f,"
							+ " :date_of_approval_of_construction_20f, :date_of_uploading_of_gazette_notification_20f, :publication_in_gazette_20f, :publication_of_notice_in_2_local_news_papers_20f)";
					
					String  privateUpdateQry = "UPDATE la_private_ira set "
							+ "collector= :private_ira_collector, submission_of_proposal_to_GM= :submission_of_proposal_to_GM, approval_of_GM= :approval_of_GM, draft_letter_to_con_for_approval_rp= :draft_letter_to_con_for_approval_rp, date_of_approval_of_construction_rp= :date_of_approval_of_construction_rp,"
							+ " date_of_uploading_of_gazette_notification_rp= :date_of_uploading_of_gazette_notification_rp,publication_in_gazette_rp= :publication_in_gazette_rp, date_of_proposal_to_DC_for_nomination= :date_of_proposal_to_DC_for_nomination,"
							+ " date_of_nomination_of_competenta_authority= :date_of_nomination_of_competenta_authority, draft_letter_to_con_for_approval_ca= :draft_letter_to_con_for_approval_ca,date_of_approval_of_construction_ca= :date_of_approval_of_construction_ca, "
							+ "date_of_uploading_of_gazette_notification_ca= :date_of_uploading_of_gazette_notification_ca, publication_in_gazette_ca= :publication_in_gazette_ca, date_of_submission_of_draft_notification_to_CALA= :date_of_submission_of_draft_notification_to_CALA, "
							+ "approval_of_CALA_20a= :approval_of_CALA_20a, draft_letter_to_con_for_approval_20a= :draft_letter_to_con_for_approval_20a,"
							+ " date_of_approval_of_construction_20a= :date_of_approval_of_construction_20a, date_of_uploading_of_gazette_notification_20a= :date_of_uploading_of_gazette_notification_20a, publication_in_gazette_20a= :publication_in_gazette_20a, "
							+ "publication_in_2_local_news_papers_20a= :publication_in_2_local_news_papers_20a, pasting_of_notification_in_villages_20a= :pasting_of_notification_in_villages_20a,"
							+ " receipt_of_grievances= :receipt_of_grievances, disposal_of_grievances= :disposal_of_grievances, date_of_submission_of_draft_notification_to_CALA_20e= :date_of_submission_of_draft_notification_to_CALA_20e, approval_of_CALA_20e= :approval_of_CALA_20e,"
							+ " draft_letter_to_con_for_approval_20e= :draft_letter_to_con_for_approval_20e, date_of_approval_of_construction_20e= :date_of_approval_of_construction_20e, "
							+ "date_of_uploading_of_gazette_notification_20e= :date_of_uploading_of_gazette_notification_20e, publication_in_gazette_20e= :publication_in_gazette_20e, publication_of_notice_in_2_local_news_papers_20e= :publication_of_notice_in_2_local_news_papers_20e,"
							+ " date_of_submission_of_draft_notification_to_CALA_20f= :date_of_submission_of_draft_notification_to_CALA_20f, approval_of_CALA_20f= :approval_of_CALA_20f,"
							+ " draft_letter_to_con_for_approval_20f= :draft_letter_to_con_for_approval_20f, date_of_approval_of_construction_20f= :date_of_approval_of_construction_20f, date_of_uploading_of_gazette_notification_20f= :date_of_uploading_of_gazette_notification_20f, "
							+ "publication_in_gazette_20f= :publication_in_gazette_20f, publication_of_notice_in_2_local_news_papers_20f= :publication_of_notice_in_2_local_news_papers_20f "
							+ "where la_id_fk= :la_id";
					
					String upLandQry = "UPDATE la_land_identification set private_land_process = 'Private IRA',modified_by=:created_by_user_id_fk,modified_date=CURRENT_TIMESTAMP where la_id= :la_id";
					
					for (LandAcquisition obj1 : obj.getPrivateIRAList()) {
						String table_name1 = "la_private_ira";
						String la_id1 = checkLAIdMethod(obj1,table_name1);
						sheet = 2;subRow++;
						if(!StringUtils.isEmpty(la_id1)) {
							obj.setLa_id(la_id1);
							SqlParameterSource paramSource = new BeanPropertySqlParameterSource(obj1);
						    count = namedParamJdbcTemplate.update(privateUpdateQry, paramSource);
						    
						    paramSource = new BeanPropertySqlParameterSource(obj1);
						    namedParamJdbcTemplate.update(upLandQry, paramSource);
						}else {
							SqlParameterSource paramSource = new BeanPropertySqlParameterSource(obj1);
						    count = namedParamJdbcTemplate.update(privateInsertQry, paramSource);
						    
						    paramSource = new BeanPropertySqlParameterSource(obj1);
						    namedParamJdbcTemplate.update(upLandQry, paramSource);
						}
					}
					sheet1 = sheet1 + obj.getPrivateIRAList().size();
				}
				if(!StringUtils.isEmpty(obj.getPrivateLAList())) {
					subRow = sheet2;
					String  privateLAInsertQry = "INSERT INTO la_private_land_acquisition "
					 		+ "(la_id_fk, name_of_the_owner, basic_rate, agriculture_tree_nos,agriculture_tree_rate, forest_tree_nos,"
					 		+ " forest_tree_rate, consent_from_owner, legal_search_report, date_of_registration, date_of_possession,  "
					 		+ " hundred_percent_Solatium, extra_25_percent, total_rate_divide_m2,"
					 		+ " land_compensation, agriculture_tree_compensation, forest_tree_compensation, structure_compensation, borewell_compensation, total_compensation,"
					 		+ " basic_rate_units, agriculture_tree_rate_units, forest_tree_rate_units)"
					 		+ "VALUES"
					 		+ "(:la_id, :name_of_the_owner, :basic_rate,  :agriculture_tree_nos, :agriculture_tree_rate, :forest_tree_nos,"
					 		+ " :forest_tree_rate, :consent_from_owner, :legal_search_report, :date_of_registration, :date_of_possession, "//:private_special_feature, 
					 		+ "  :hundred_percent_Solatium, :extra_25_percent, :total_rate_divide_m2,"
					 		+ " :land_compensation, :agriculture_tree_compensation, :forest_tree_compensation, :structure_compensation, :borewell_compensation, :total_compensation,"
					 		+ "  :basic_rate_units, :agriculture_tree_rate_units, :forest_tree_rate_units)";
					 
					String  privateLAUpdateQry = "UPDATE la_private_land_acquisition SET "
					 		+ " name_of_the_owner= :name_of_the_owner, basic_rate= :basic_rate,  agriculture_tree_nos= :agriculture_tree_nos, agriculture_tree_rate= :agriculture_tree_rate, forest_tree_nos= :forest_tree_nos,"
					 		+ "forest_tree_rate= :forest_tree_rate, consent_from_owner= :consent_from_owner, legal_search_report= :legal_search_report, date_of_registration= :date_of_registration, date_of_possession= :date_of_possession,  "//special_feature= :private_special_feature, 
					 		+ " hundred_percent_Solatium= :hundred_percent_Solatium, extra_25_percent= :extra_25_percent, total_rate_divide_m2= :total_rate_divide_m2,"
					 		+ "land_compensation= :land_compensation, agriculture_tree_compensation= :agriculture_tree_compensation, forest_tree_compensation= :forest_tree_compensation, structure_compensation= :structure_compensation, borewell_compensation= :borewell_compensation, "
					 		+ "total_compensation= :total_compensation,basic_rate_units= :basic_rate_units,agriculture_tree_rate_units= :agriculture_tree_rate_units,forest_tree_rate_units= :forest_tree_rate_units  "
					 		+ "where la_id_fk= :la_id";
					
					String upLandQry = "UPDATE la_land_identification set private_land_process = 'Private DPM',modified_by=:created_by_user_id_fk,modified_date=CURRENT_TIMESTAMP where la_id= :la_id";
					for (LandAcquisition obj2 : obj.getPrivateLAList()) {
						sheet = 4;subRow++;
						String table_name2 = "la_private_land_acquisition";
						String la_id2 = checkLAIdMethod(obj2,table_name2);
						obj.setType_of_land("Private");
						if(!StringUtils.isEmpty(la_id2)) {
							obj.setLa_id(la_id2);
							SqlParameterSource paramSource = new BeanPropertySqlParameterSource(obj2);
						    count = namedParamJdbcTemplate.update(privateLAUpdateQry, paramSource);
						    
						    paramSource = new BeanPropertySqlParameterSource(obj2);
						    namedParamJdbcTemplate.update(upLandQry, paramSource);
						}else {
							SqlParameterSource paramSource = new BeanPropertySqlParameterSource(obj2);
						    count = namedParamJdbcTemplate.update(privateLAInsertQry, paramSource);
						    
						    paramSource = new BeanPropertySqlParameterSource(obj2);
						    namedParamJdbcTemplate.update(upLandQry, paramSource);
						}
					}
					sheet2 = sheet2 + obj.getPrivateLAList().size();
				}
				if(!StringUtils.isEmpty(obj.getPrivateLVList())) {
					subRow = sheet3;
					String privateInsertSubQry = "INSERT INTO la_private_land_valuation "
					 		+ "(la_id_fk, forest_tree_survey, forest_tree_valuation, forest_tree_valuation_status_fk, horticulture_tree_survey, horticulture_tree_valuation, "
					 		+ "structure_survey, structure_valuation, borewell_survey, borewell_valuation, horticulture_tree_valuation_status_fk, structure_valuation_status_fk, "
					 		+ "borewell_valuation_status_fk,  date_of_rfp_to_adtp, date_of_rate_fixation_of_land, sdo_demand_for_payment, "
					 		+ "date_of_approval_for_payment, payment_amount, payment_date, payment_amount_units)"
					 		+ "VALUES"
					 		+ "(:la_id, :forest_tree_survey, :forest_tree_valuation, :forest_tree_valuation_status_fk, :horticulture_tree_survey, :horticulture_tree_valuation,"
					 		+ " :structure_survey, :structure_valuation, :borewell_survey, :borewell_valuation, :horticulture_tree_valuation_status_fk, :structure_valuation_status_fk,"
					 		+ " :borewell_valuation_status_fk, :date_of_rfp_to_adtp, :date_of_rate_fixation_of_land, :sdo_demand_for_payment,"
					 		+ " :date_of_approval_for_payment, :payment_amount, :private_payment_date, :payment_amount_units)";
					 
					String privateUpdateSubQry = "UPDATE la_private_land_valuation SET "
					 		+ " forest_tree_survey=:forest_tree_survey, forest_tree_valuation= :forest_tree_valuation, forest_tree_valuation_status_fk= :forest_tree_valuation_status_fk, horticulture_tree_survey= :horticulture_tree_survey, horticulture_tree_valuation= :horticulture_tree_valuation, "
					 		+ "structure_survey= :structure_survey, structure_valuation= :structure_valuation, borewell_survey= :borewell_survey, borewell_valuation= :borewell_valuation, horticulture_tree_valuation_status_fk= :horticulture_tree_valuation_status_fk, structure_valuation_status_fk= :structure_valuation_status_fk, "
					 		+ "borewell_valuation_status_fk=:borewell_valuation_status_fk, date_of_rfp_to_adtp= :date_of_rfp_to_adtp, date_of_rate_fixation_of_land= :date_of_rate_fixation_of_land, sdo_demand_for_payment= :sdo_demand_for_payment, "
					 		+ "date_of_approval_for_payment= :date_of_approval_for_payment, payment_amount= :payment_amount, payment_date= :private_payment_date,payment_amount_units= :payment_amount_units  "
					 		+ "where la_id_fk= :la_id";
					
					for (LandAcquisition obj3 : obj.getPrivateLVList()) {
						sheet = 3;subRow++;
						String table_name3 = "la_private_land_valuation";
						String la_id3 = checkLAIdMethod(obj3,table_name3);
						obj.setType_of_land("Private");
						if(!StringUtils.isEmpty(la_id3)) {
							obj.setLa_id(la_id3);
							SqlParameterSource paramSource = new BeanPropertySqlParameterSource(obj3);
						    count = namedParamJdbcTemplate.update(privateUpdateSubQry, paramSource);
						}else {
							SqlParameterSource paramSource = new BeanPropertySqlParameterSource(obj3);
						    count = namedParamJdbcTemplate.update(privateInsertSubQry, paramSource);
						}
					}
					sheet3 = sheet3 + obj.getPrivateLVList().size();
				}
				if(!StringUtils.isEmpty(obj.getGovList())) {
					subRow = sheet4;
					String govInsertQry = "INSERT INTO la_government_land_acquisition"
							+ "( la_id_fk, proposal_submission,  valuation_date, letter_for_payment, amount_demanded, "
							+ " approval_for_payment, payment_date, amount_paid,  possession_date,"//special_feature
							+ "amount_demanded_units, amount_paid_units)"
							+ "VALUES"
							+ "(:la_id, :proposal_submission,  :valuation_date, :letter_for_payment,:amount_demanded, "
							+ "  :approval_for_payment, :payment_date, :amount_paid,  :possession_date, " // :special_feature, 
							+ "  :amount_demanded_units, :amount_paid_units)";
					
					String govUpdateQry = "UPDATE  la_government_land_acquisition SET "
							+ "  valuation_date= :valuation_date, letter_for_payment= :letter_for_payment, amount_demanded= :amount_demanded, "
							+ " approval_for_payment= :approval_for_payment, payment_date= :payment_date, amount_paid= :amount_paid,  possession_date= :possession_date, "
							+ "amount_demanded_units= :amount_demanded_units, amount_paid_units= :amount_paid_units "
							+ "where  la_id_fk= :la_id";
					for (LandAcquisition obj4 : obj.getGovList()) {
						sheet = 5;subRow++;
						String table_name4 = "la_government_land_acquisition";
						String la_id4 = checkLAIdMethod(obj4,table_name4);
						obj.setType_of_land("Government");
						if(!StringUtils.isEmpty(la_id4)) {
							obj.setLa_id(la_id4);
							SqlParameterSource paramSource = new BeanPropertySqlParameterSource(obj4);
						    count = namedParamJdbcTemplate.update(govUpdateQry, paramSource);
						}else {
							SqlParameterSource paramSource = new BeanPropertySqlParameterSource(obj4);
						    count = namedParamJdbcTemplate.update(govInsertQry, paramSource);
						} 
					}
					sheet4 = sheet4 + obj.getGovList().size();
				}
				if(!StringUtils.isEmpty(obj.getForestList())) {
					subRow = sheet5;
					String forestInsertSubQry = "INSERT INTO la_forest_land_acquisition "
					 		+ "( la_id_fk, on_line_submission, submission_date_to_dycfo, submission_date_to_ccf_thane, submission_date_to_nodal_officer, "
					 		+ "submission_date_to_revenue_secretary_mantralaya, submission_date_to_regional_office_nagpur, date_of_approval_by_regional_office_nagpur, valuation_by_dycfo, "
					 		+ "demanded_amount, payment_amount, approval_for_payment, payment_date, possession_date, survey_number,"//, special_feature
					 		+ " demanded_amount_units, payment_amount_units)"
					 		+ "VALUES"
					 		+ "( :la_id, :forest_online_submission, :forest_submission_date_to_dycfo, :forest_submission_date_to_ccf_thane, :forest_submission_date_to_nodal_officer, "
					 		+ ":forest_submission_date_to_revenue_secretary_mantralaya, :forest_submission_date_to_regional_office_nagpur, :forest_date_of_approval_by_regional_office_nagpur, :forest_valuation_by_dycfo,"
					 		+ ":forest_demanded_amount, :forest_payment_amount, :forest_approval_for_payment, :forest_payment_date, :forest_possession_date, :survey_number, "// :forest_special_feature,
					 		+ ":demanded_amount_units_forest, :payment_amount_units_forest)";
					
					String forestUpdateSubQry = "UPDATE la_forest_land_acquisition SET "
					 		+ " on_line_submission= :forest_online_submission, submission_date_to_dycfo= :forest_submission_date_to_dycfo, submission_date_to_ccf_thane= :forest_submission_date_to_ccf_thane, submission_date_to_nodal_officer= :forest_submission_date_to_nodal_officer, "
					 		+ "submission_date_to_revenue_secretary_mantralaya= :forest_submission_date_to_revenue_secretary_mantralaya, submission_date_to_regional_office_nagpur= :forest_submission_date_to_regional_office_nagpur, date_of_approval_by_regional_office_nagpur= :forest_date_of_approval_by_regional_office_nagpur, valuation_by_dycfo= :forest_valuation_by_dycfo, "
					 		+ "demanded_amount= :forest_demanded_amount, payment_amount= :forest_payment_amount, approval_for_payment= :forest_approval_for_payment, payment_date= :forest_payment_date, possession_date= :forest_possession_date,  "//, special_feature= :forest_special_feature
					 		+ " demanded_amount_units= :demanded_amount_units_forest,payment_amount_units= :payment_amount_units_forest   "
					 		+ " where la_id_fk= :la_id ";

					for (LandAcquisition obj5 : obj.getForestList()) {
						sheet = 6;subRow++;
						String table_name5 = "la_forest_land_acquisition";
						String la_id5 = checkLAIdMethod(obj5,table_name5);
						obj.setType_of_land("Forest");
						if(!StringUtils.isEmpty(la_id5)) {
							obj.setLa_id(la_id5);
							SqlParameterSource paramSource = new BeanPropertySqlParameterSource(obj5);
						    count = namedParamJdbcTemplate.update(forestUpdateSubQry, paramSource);
						}else {
							SqlParameterSource paramSource = new BeanPropertySqlParameterSource(obj5);
						    count = namedParamJdbcTemplate.update(forestInsertSubQry, paramSource);
						}
					}
					sheet5 = sheet5 + obj.getForestList().size();
				}
				if(!StringUtils.isEmpty(obj.getRailwayList())) {
					subRow = sheet6;
					String railwayInsertSubQry = " INSERT INTO la_railway_land_acquisition"
					 		+ "(la_id_fk, online_submission, submission_date_to_DyCFO, "
					 		+ "submission_date_to_CCF_Thane, [submission_date_to_nodal_officer/CCF Nagpur], submission_date_to_revenue_secretary_mantralaya, "
					 		+ "submission_date_to_regional_office_nagpur, date_of_approval_by_Rregional_Office_agpur, valuation_by_DyCFO, demanded_amount, "
					 		+ "approval_for_payment, payment_date, payment_amount, possession_date, "
					 		+ "  demanded_amount_units, payment_amount_units)"
					 		+ "VALUES"
					 		+ "(:la_id, :railway_online_submission, :railway_submission_date_to_DyCFO, "
					 		+ ":railway_submission_date_to_CCF_Thane, :railway_submission_date_to_nodal_officer_CCF_Nagpur, :railway_submission_date_to_revenue_secretary_mantralaya, "
					 		+ ":railway_submission_date_to_regional_office_nagpur, :railway_date_of_approval_by_Rregional_Office_agpur, :railway_valuation_by_DyCFO, :railway_demanded_amount, "
					 		+ ":railway_approval_for_payment, :railway_payment_date, :railway_payment_amount,  :railway_possession_date, "//, :railway_special_feature
					 		+ "  :demanded_amount_units, :payment_amount_units_railway)";
					
					String railwayUpdateSubQry = " UPDATE la_railway_land_acquisition SET "
					 		+ "survey_number= :survey_number, online_submission= :railway_online_submission, submission_date_to_DyCFO= :railway_submission_date_to_DyCFO, "
					 		+ "submission_date_to_CCF_Thane= :railway_submission_date_to_CCF_Thane, [submission_date_to_nodal_officer/CCF Nagpur]= :railway_submission_date_to_nodal_officer_CCF_Nagpur, submission_date_to_revenue_secretary_mantralaya= :railway_submission_date_to_revenue_secretary_mantralaya,  "
					 		+ "submission_date_to_regional_office_nagpur= :railway_submission_date_to_regional_office_nagpur,date_of_approval_by_Rregional_Office_agpur= :railway_date_of_approval_by_Rregional_Office_agpur, valuation_by_DyCFO= :railway_valuation_by_DyCFO, demanded_amount= :railway_demanded_amount, "
					 		+ "approval_for_payment= :railway_approval_for_payment, payment_date= :railway_payment_date, payment_amount= :railway_payment_amount,  possession_date= :railway_possession_date,  "//special_feature= :railway_special_feature, 
					 		+ "demanded_amount_units= :demanded_amount_units, payment_amount_units= :payment_amount_units_railway   "
					 		+ "where la_id_fk= :la_id ";
					for (LandAcquisition obj6 : obj.getRailwayList()) {
						sheet = 7;subRow++;
						String table_name6 = "la_railway_land_acquisition";
						String la_id6 = checkLAIdMethod(obj6,table_name6);
						obj.setType_of_land("Railway");
						if(!StringUtils.isEmpty(la_id6)) {
							obj.setLa_id(la_id6);
							SqlParameterSource paramSource = new BeanPropertySqlParameterSource(obj6);
						    count = namedParamJdbcTemplate.update(railwayUpdateSubQry, paramSource);
						}else {
							SqlParameterSource paramSource = new BeanPropertySqlParameterSource(obj6);
						    count = namedParamJdbcTemplate.update(railwayInsertSubQry, paramSource);
						}
					}
					sheet6 = sheet6 + obj.getRailwayList().size();
				}
				count = lasList.size();
			   
			}
		   
		   transactionManager.commit(status);
		}catch(Exception e){ 
			transactionManager.rollback(status);
			e.printStackTrace();
			errMsg = e.getMessage();
		}
		String arr[] = new String[5];
		arr[0] = errMsg;
	    arr[1] = String.valueOf(count);
	    arr[2] = String.valueOf(row);
	    arr[3] = String.valueOf(sheet);
	    arr[4] = String.valueOf(subRow);
		return arr;
	}

	// checking if given id is alredy in table or not 
	
	private String getSubCategoryNo(LandAcquisition obj) {
		LandAcquisition dObj = null;
		String subCateroryNo = null;
		try {
			String qry ="select id from la_sub_category where la_sub_category = ? and la_category_fk = ? " ;
			dObj = (LandAcquisition)jdbcTemplate.queryForObject(qry, new Object[] {obj.getLa_sub_category_fk(),obj.getCategory_fk()}, new BeanPropertyRowMapper<LandAcquisition>(LandAcquisition.class));
			subCateroryNo = dObj.getId();
			return subCateroryNo;
		}catch(Exception e){ 
			subCateroryNo = null;
			return subCateroryNo;
		}
	}

	private String checkLAIdMethod(LandAcquisition obj, String table_name) {
	    String laId = null;
	    String column_name = "la_id";

	    try {
	        if (!"la_land_identification".equals(table_name)) {
	            column_name = "la_id_fk";
	        }

	        String qry = "select " + column_name + " as la_id from " + table_name + " where " + column_name + " = ?";

	        LandAcquisition dObj = jdbcTemplate.queryForObject(
	            qry,
	            new Object[]{obj.getLa_id()},
	            new BeanPropertyRowMapper<>(LandAcquisition.class)
	        );

	        if (dObj != null && dObj.getLa_id() != null) {
	            laId = dObj.getLa_id();
	        } else {
	            laId = obj.getProject_id_fk(); // fallback if null
	        }
	    } catch (org.springframework.dao.EmptyResultDataAccessException e) {
	        // No matching row found → fallback
	        laId = obj.getProject_id_fk();
	    } catch (Exception e) {
	        // Any other DB error → fallback
	        laId = obj.getProject_id_fk();
	    }

	    return laId;
	}


	@Override
	public List<LandAcquisition> getLaLandStatus() throws Exception {
		List<LandAcquisition> objsList = null;
		try {
			String qry ="select la_land_status from la_land_status";
				objsList = jdbcTemplate.query( qry, new BeanPropertyRowMapper<LandAcquisition>(LandAcquisition.class));	
		}catch(Exception e){ 
		throw new Exception(e);
		}
		return objsList;
	}

	@Override
	public List<LandAcquisition> getLandAcquisitionList(LandAcquisition obj) throws Exception {
		List<LandAcquisition> objsList = null;
		try {
			String qry ="select distinct la_id,li.remarks,cast(li.area_to_be_acquired as CHAR) as area_to_be_acquired,ISNULL(li.category_fk,c.la_category) as type_of_land,li.la_land_status_fk, li.project_id_fk,li.project_id_fk,p.project_name,sc.la_sub_category as sub_category_of_land, li.survey_number, li.village_id, li.village, taluka, dy_slr, sdo, li.collector, FORMAT(proposal_submission_date_to_collector,'dd-MM-yyyy') AS proposal_submission_date_to_collector, cast(area_of_plot as CHAR) as area_of_plot, jm_fee_amount,jm_fee_amount_units, " + 
					"li.special_feature,latitude,longitude,cast(li.area_acquired as CHAR) as area_acquired,li.private_land_process,cast(chainage_from as CHAR) as chainage_from,cast(chainage_to as CHAR) as chainage_to, FORMAT(jm_fee_letter_received_date,'dd-MM-yyyy') AS jm_fee_letter_received_date,FORMAT(jm_fee_paid_date,'dd-MM-yyyy') AS jm_fee_paid_date,FORMAT(jm_start_date,'dd-MM-yyyy') AS  jm_start_date,FORMAT(jm_completion_date,'dd-MM-yyyy') AS jm_completion_date, FORMAT(jm_sheet_date_to_sdo,'dd-MM-yyyy') AS jm_sheet_date_to_sdo, jm_remarks, jm_approval, li.issues " + 
					" from la_land_identification li " +
					"left join land_executives le on li.project_id_fk = le.project_id_fk  "+
					"left join project p on li.project_id_fk = p.project_id "
					+"left join la_sub_category sc on li.la_sub_category_fk = sc.id "
					+"left join la_category c on sc.la_category_fk = c.la_category "
					+"where la_id is not null  ";
			int arrSize = 0;
			
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getLa_land_status_fk())) {
				qry = qry + " and la_land_status_fk = ? ";
				arrSize++;
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				qry = qry + " and li.project_id_fk = ? ";
				arrSize++;
			}	
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getVillage())) {
				qry = qry + " and village = ? ";
				arrSize++;
			}	
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getType_of_land())) {
				qry = qry + " and c.la_category = ? ";
				arrSize++;
			}	
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getSub_category_of_land())) {
				qry = qry + " and sc.la_sub_category = ? ";
				arrSize++;
			}	
 			if(!StringUtils.isEmpty(obj) &&  !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
 				qry = qry + " and le.executive_user_id_fk = ? ";
 				arrSize++;
			}
 			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getSearchStr())) {
				qry = qry + " and (li.project_id_fk like ? or survey_number like ? or village like ?"
						+ " or c.la_category like ? or sc.la_sub_category like ? or area_of_plot like ?)";
				arrSize++;
				arrSize++;
				arrSize++;
				arrSize++;
				arrSize++;
				arrSize++;
			}			
 			
			Object[] pValues = new Object[arrSize];
			int i = 0;
			
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getLa_land_status_fk())) {
				pValues[i++] = obj.getLa_land_status_fk();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				pValues[i++] = obj.getProject_id_fk();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getVillage())) {
				pValues[i++] = obj.getVillage();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getType_of_land())) {
				pValues[i++] = obj.getType_of_land();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getSub_category_of_land())) {
				pValues[i++] = obj.getSub_category_of_land();
			}
			if(!StringUtils.isEmpty(obj) &&  !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
				pValues[i++] = obj.getUser_id();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getSearchStr())) {
				pValues[i++] = "%"+obj.getSearchStr()+"%";
				pValues[i++] = "%"+obj.getSearchStr()+"%";
				pValues[i++] = "%"+obj.getSearchStr()+"%";
				pValues[i++] = "%"+obj.getSearchStr()+"%";
				pValues[i++] = "%"+obj.getSearchStr()+"%";
				pValues[i++] = "%"+obj.getSearchStr()+"%";
			}			
		    objsList = jdbcTemplate.query( qry,pValues, new BeanPropertyRowMapper<LandAcquisition>(LandAcquisition.class));

		}catch(Exception e){ 
			e.printStackTrace();
			throw new Exception(e);
		}
		return objsList;
	}

	@Override
	public List<LandAcquisition> geprivateIRAList(String la_id) throws Exception {
		List<LandAcquisition> objList = null;
		try {
			String qry = "select la_id_fk,ira.collector as private_ira_collector, FORMAT(submission_of_proposal_to_GM ,'dd-MM-yyyy') AS submission_of_proposal_to_GM,FORMAT(approval_of_GM ,'dd-MM-yyyy') AS  approval_of_GM,FORMAT(draft_letter_to_con_for_approval_rp ,'dd-MM-yyyy') AS draft_letter_to_con_for_approval_rp,FORMAT(date_of_approval_of_construction_rp ,'dd-MM-yyyy') AS  date_of_approval_of_construction_rp,FORMAT(date_of_uploading_of_gazette_notification_rp ,'dd-MM-yyyy') AS date_of_uploading_of_gazette_notification_rp," + 
					"FORMAT(publication_in_gazette_rp ,'dd-MM-yyyy') AS publication_in_gazette_rp,FORMAT(date_of_proposal_to_DC_for_nomination ,'dd-MM-yyyy') AS  date_of_proposal_to_DC_for_nomination, FORMAT(date_of_nomination_of_competenta_authority ,'dd-MM-yyyy') AS date_of_nomination_of_competenta_authority, FORMAT(draft_letter_to_con_for_approval_ca ,'dd-MM-yyyy') AS draft_letter_to_con_for_approval_ca, FORMAT(date_of_approval_of_construction_ca ,'dd-MM-yyyy') AS date_of_approval_of_construction_ca, " + 
					"FORMAT(date_of_uploading_of_gazette_notification_ca ,'dd-MM-yyyy') AS date_of_uploading_of_gazette_notification_ca, FORMAT(publication_in_gazette_ca ,'dd-MM-yyyy') AS publication_in_gazette_ca, FORMAT(date_of_submission_of_draft_notification_to_CALA ,'dd-MM-yyyy') AS date_of_submission_of_draft_notification_to_CALA,FORMAT(approval_of_CALA_20a ,'dd-MM-yyyy') AS approval_of_CALA_20a,FORMAT(draft_letter_to_con_for_approval_20a ,'dd-MM-yyyy') AS draft_letter_to_con_for_approval_20a," + 
					"FORMAT(date_of_approval_of_construction_20a ,'dd-MM-yyyy') AS date_of_approval_of_construction_20a,FORMAT(date_of_uploading_of_gazette_notification_20a ,'dd-MM-yyyy') AS date_of_uploading_of_gazette_notification_20a,FORMAT(publication_in_gazette_20a ,'dd-MM-yyyy') AS publication_in_gazette_20a,FORMAT(publication_in_2_local_news_papers_20a ,'dd-MM-yyyy') AS publication_in_2_local_news_papers_20a,FORMAT(pasting_of_notification_in_villages_20a ,'dd-MM-yyyy') AS pasting_of_notification_in_villages_20a," + 
					"FORMAT(receipt_of_grievances ,'dd-MM-yyyy') AS  receipt_of_grievances, FORMAT(disposal_of_grievances ,'dd-MM-yyyy') AS disposal_of_grievances, FORMAT(date_of_submission_of_draft_notification_to_CALA_20e ,'dd-MM-yyyy') AS date_of_submission_of_draft_notification_to_CALA_20e, FORMAT(approval_of_CALA_20e ,'dd-MM-yyyy') AS  approval_of_CALA_20e,FORMAT(draft_letter_to_con_for_approval_20e ,'dd-MM-yyyy') AS  draft_letter_to_con_for_approval_20e,"
					+ "FORMAT(date_of_approval_of_construction_20e ,'dd-MM-yyyy') AS  date_of_approval_of_construction_20e,FORMAT(date_of_uploading_of_gazette_notification_20e ,'dd-MM-yyyy') AS date_of_uploading_of_gazette_notification_20e,FORMAT(publication_in_gazette_20e ,'dd-MM-yyyy') AS  publication_in_gazette_20e,FORMAT(publication_of_notice_in_2_local_news_papers_20e ,'dd-MM-yyyy') AS publication_of_notice_in_2_local_news_papers_20e,FORMAT(date_of_submission_of_draft_notification_to_CALA_20f ,'dd-MM-yyyy') AS date_of_submission_of_draft_notification_to_CALA_20f," + 
					"FORMAT(approval_of_CALA_20f ,'dd-MM-yyyy') AS approval_of_CALA_20f,FORMAT(draft_letter_to_con_for_approval_20f ,'dd-MM-yyyy') AS draft_letter_to_con_for_approval_20f,FORMAT(date_of_approval_of_construction_20f ,'dd-MM-yyyy') AS date_of_approval_of_construction_20f,FORMAT(date_of_uploading_of_gazette_notification_20f ,'dd-MM-yyyy') AS date_of_uploading_of_gazette_notification_20f,FORMAT(publication_in_gazette_20f ,'dd-MM-yyyy') AS publication_in_gazette_20f," + 
					"FORMAT(publication_of_notice_in_2_local_news_papers_20f ,'dd-MM-yyyy') AS publication_of_notice_in_2_local_news_papers_20f " + 
					"from la_private_ira ira " + 
					"left join la_land_identification li on ira.la_id_fk = li.la_id  " + 
					"where la_id_fk = ? ";
			
			objList = jdbcTemplate.query( qry, new Object[] {la_id}, new BeanPropertyRowMapper<LandAcquisition>(LandAcquisition.class));
			
		}catch(Exception e){ 
			e.printStackTrace();
			throw new Exception(e);
		}
		return objList;
	}

	@Override
	public List<LandAcquisition> getPrivateValList(String la_id) throws Exception {
		List<LandAcquisition> objList = null;
		try {
			String qry = "select la_id_fk,lpv.payment_amount_units,FORMAT(lpv.forest_tree_survey ,'dd-MM-yyyy') AS forest_tree_survey,FORMAT(lpv.forest_tree_valuation ,'dd-MM-yyyy') AS forest_tree_valuation, lpv.forest_tree_valuation_status_fk,FORMAT(lpv.horticulture_tree_survey ,'dd-MM-yyyy') AS horticulture_tree_survey,FORMAT(lpv.horticulture_tree_valuation ,'dd-MM-yyyy') AS horticulture_tree_valuation," + 
					"FORMAT(lpv.structure_survey ,'dd-MM-yyyy') AS structure_survey,FORMAT(lpv.structure_valuation ,'dd-MM-yyyy') AS structure_valuation,FORMAT(lpv.borewell_survey ,'dd-MM-yyyy') AS borewell_survey,FORMAT(lpv.borewell_valuation ,'dd-MM-yyyy') AS borewell_valuation, lpv.horticulture_tree_valuation_status_fk, lpv.structure_valuation_status_fk," + 
					"lpv.borewell_valuation_status_fk, lpv.rfp_to_adtp_status_fk, FORMAT(lpv.date_of_rfp_to_adtp ,'dd-MM-yyyy') AS date_of_rfp_to_adtp,FORMAT(lpv.date_of_rate_fixation_of_land ,'dd-MM-yyyy') AS date_of_rate_fixation_of_land, FORMAT(lpv.sdo_demand_for_payment ,'dd-MM-yyyy') AS sdo_demand_for_payment,FORMAT(lpv.date_of_approval_for_payment ,'dd-MM-yyyy') AS date_of_approval_for_payment," + 
					"cast(lpv.payment_amount as CHAR) as payment_amount, FORMAT(lpv.payment_date ,'dd-MM-yyyy') AS private_payment_date  " + 
					" from la_private_land_valuation lpv " + 
					"left join la_land_identification li on lpv.la_id_fk = li.la_id  " + 
					"where la_id_fk = ? ";
			
			objList = jdbcTemplate.query( qry, new Object[] {la_id}, new BeanPropertyRowMapper<LandAcquisition>(LandAcquisition.class));
			
		}catch(Exception e){ 
			e.printStackTrace();
			throw new Exception(e);
		}
		return objList;
	}

	@Override
	public List<LandAcquisition> getPrivateLandList(String la_id) throws Exception {
		List<LandAcquisition> objList = null;
		try {
			String qry = "select la_id_fk,lpa.basic_rate_units,lpa.agriculture_tree_rate_units,lpa.forest_tree_rate_units, lpa.name_of_the_owner, lpa.basic_rate, isnull(lpa.agriculture_tree_nos,0) as agriculture_tree_nos, lpa.agriculture_tree_rate, isnull(lpa.forest_tree_nos,0) as forest_tree_nos," + 
					"lpa.forest_tree_rate,FORMAT(lpa.consent_from_owner,'dd-MM-yyyy') AS consent_from_owner, FORMAT(lpa.legal_search_report,'dd-MM-yyyy') AS legal_search_report, FORMAT(lpa.date_of_registration,'dd-MM-yyyy') AS date_of_registration, FORMAT(lpa.date_of_possession,'dd-MM-yyyy') AS date_of_possession, lpa.possession_status_fk as private_possession_status_fk," + 
					"lpa.hundred_percent_Solatium,lpa.extra_25_percent, lpa.total_rate_divide_m2,lpa.land_compensation," + 
					"lpa.agriculture_tree_compensation,lpa.forest_tree_compensation,lpa.structure_compensation,lpa.borewell_compensation,lpa.total_compensation" + 
					" from la_private_land_acquisition lpa " + 
					"left join la_land_identification li on lpa.la_id_fk = li.la_id  " + 
					"where la_id_fk = ? ";
			
			objList = jdbcTemplate.query( qry, new Object[] {la_id}, new BeanPropertyRowMapper<LandAcquisition>(LandAcquisition.class));
			
		}catch(Exception e){ 
			e.printStackTrace();
			throw new Exception(e);
		}
		return objList;
	}

	@Override
	public List<LandAcquisition> getGovList(String la_id) throws Exception {
		List<LandAcquisition> objList = null;
		try {
			String qry = "select la_id_fk,lg.id, lg.la_id_fk,FORMAT(lg.proposal_submission,'dd-MM-yyyy') AS proposal_submission, lg.proposal_submission_status_fk, FORMAT(lg.valuation_date,'dd-MM-yyyy') AS valuation_date, FORMAT(lg.letter_for_payment,'dd-MM-yyyy') AS letter_for_payment," + 
					"lg.amount_demanded,cast(lg.lfp_status_fk as CHAR) as lfp_status_fk,FORMAT(lg.approval_for_payment,'dd-MM-yyyy') AS approval_for_payment,FORMAT(lg.payment_date,'dd-MM-yyyy') AS payment_date, lg.amount_paid, lg.payment_status_fk, FORMAT(lg.possession_date,'dd-MM-yyyy') AS possession_date," + 
					"lg.possession_status_fk,FORMAT(lg.planned_date_of_possession ,'dd-MM-yyyy') as planned_date_of_possession " + 
					" from la_government_land_acquisition lg " + 
					"left join la_land_identification li on lg.la_id_fk = li.la_id  " + 
					"where la_id_fk = ? ";
			
			objList = jdbcTemplate.query( qry, new Object[] {la_id}, new BeanPropertyRowMapper<LandAcquisition>(LandAcquisition.class));
			
		}catch(Exception e){ 
			e.printStackTrace();
			throw new Exception(e);
		}
		return objList;
	}

	@Override
	public List<LandAcquisition> getForestList(String la_id) throws Exception {
		List<LandAcquisition> objList = null;
		try {
			String qry = "select la_id_fk, FORMAT(lf.on_line_submission,'dd-MM-yyyy') AS forest_online_submission, FORMAT(lf.submission_date_to_dycfo,'dd-MM-yyyy') AS forest_submission_date_to_dycfo, FORMAT(lf.submission_date_to_ccf_thane,'dd-MM-yyyy') AS forest_submission_date_to_ccf_thane, " + 
					"FORMAT(lf.submission_date_to_nodal_officer,'dd-MM-yyyy') AS forest_submission_date_to_nodal_officer, FORMAT(lf.submission_date_to_revenue_secretary_mantralaya,'dd-MM-yyyy') AS forest_submission_date_to_revenue_secretary_mantralaya, FORMAT(lf.submission_date_to_regional_office_nagpur,'dd-MM-yyyy') AS forest_submission_date_to_regional_office_nagpur," + 
					" FORMAT(lf.date_of_approval_by_regional_office_nagpur,'dd-MM-yyyy') AS forest_date_of_approval_by_regional_office_nagpur, FORMAT(lf.valuation_by_dycfo,'dd-MM-yyyy') AS forest_valuation_by_dycfo,cast(lf.demanded_amount as CHAR) as forest_demanded_amount,cast(lf.payment_amount  as CHAR) as forest_payment_amount, FORMAT(lf.approval_for_payment,'dd-MM-yyyy') AS forest_approval_for_payment" + 
					", FORMAT(lf.payment_date,'dd-MM-yyyy') AS forest_payment_date,FORMAT(lf.possession_date,'dd-MM-yyyy') AS forest_possession_date,lf.possession_status_fk as forest_possession_status_fk," + 
					"lf.payment_status_fk as forest_payment_status_fk" + 
					" from la_forest_land_acquisition lf " + 
					"left join la_land_identification li on lf.la_id_fk = li.la_id  " + 
					"where la_id_fk = ? ";
			
			objList = jdbcTemplate.query( qry, new Object[] {la_id}, new BeanPropertyRowMapper<LandAcquisition>(LandAcquisition.class));
			
		}catch(Exception e){ 
			e.printStackTrace();
			throw new Exception(e);
		}
		return objList;
	}

	@Override
	public List<LandAcquisition> getRailwayList(String la_id) throws Exception {
		List<LandAcquisition> objList = null;
		try {
			String qry = "select la_id_fk,lr.demanded_amount_units,lr.payment_amount_units as payment_amount_units_railway,FORMAT(lr.online_submission,'dd-MM-yyyy') AS railway_online_submission," + 
					"FORMAT(lr.submission_date_to_DyCFO,'dd-MM-yyyy') AS railway_submission_date_to_DyCFO, FORMAT(lr.submission_date_to_CCF_Thane,'dd-MM-yyyy') AS railway_submission_date_to_CCF_Thane, FORMAT(lr.[submission_date_to_nodal_officer/CCF Nagpur],'dd-MM-yyyy') AS railway_submission_date_to_nodal_officer_CCF_Nagpur, " + 
					" FORMAT(lr.submission_date_to_revenue_secretary_mantralaya,'dd-MM-yyyy') AS railway_submission_date_to_revenue_secretary_mantralaya, FORMAT(lr.submission_date_to_regional_office_nagpur,'dd-MM-yyyy') AS railway_submission_date_to_regional_office_nagpur, FORMAT( lr.date_of_approval_by_Rregional_Office_agpur,'dd-MM-yyyy') AS railway_date_of_approval_by_Rregional_Office_agpur," + 
					"FORMAT(cast(lr.valuation_by_DyCFO as date) ,'dd-MM-yyyy') AS railway_valuation_by_DyCFO, lr.demanded_amount as railway_demanded_amount, FORMAT(cast(lr.approval_for_payment as date),'dd-MM-yyyy') AS railway_approval_for_payment, FORMAT(lr.payment_date,'dd-MM-yyyy') AS railway_payment_date,lr.payment_amount as railway_payment_amount, lr.payment_status as railway_payment_status, FORMAT(lr.possession_date,'dd-MM-yyyy') AS railway_possession_date, lr.possession_status as railway_possession_status" + 
					" from la_railway_land_acquisition lr " + 
					"left join la_land_identification li on lr.la_id_fk = li.la_id  " + 
					"where la_id_fk = ? ";
			
			objList = jdbcTemplate.query( qry, new Object[] {la_id}, new BeanPropertyRowMapper<LandAcquisition>(LandAcquisition.class));
			
		}catch(Exception e){ 
			e.printStackTrace();
			throw new Exception(e);
		}
		return objList;
	}

	@Override
	public boolean checkSurveyNumber(String survey_number, String village_id, String la_id) throws Exception {
		// TODO Auto-generated method stub
		return false;
	}

	@Override
	public List<LandAcquisition> getLADetails(LandAcquisition dObj) throws Exception {
		List<LandAcquisition> objList = null;
		try {
			String qry ="select distinct la_id,survey_number,li.remarks,li.area_to_be_acquired,c1.contract_id as contract_id_fk,li.area_acquired,li.category_fk as type_of_land,li.la_land_status_fk,li.project_id_fk,p.project_name,ISNULL(li.category_fk,c.la_category) as type_of_land ,sc.la_sub_category as sub_category_of_land,village_id,la_sub_category_fk,village " + 
					" from la_land_identification li " + 
					"left join contract c1 on c1.project_id_fk = li.project_id_fk "
					+ "left join land_executives le on li.project_id_fk = le.project_id_fk  "+
					"left join project p on li.project_id_fk = p.project_id "
					+"left join la_sub_category sc on li.la_sub_category_fk = sc.id "
					+"left join la_category c on sc.la_category_fk = c.la_category "
					+"where la_id is not null  and la_id=? ";			
			objList = jdbcTemplate.query( qry, new Object[] {dObj.getLa_id()}, new BeanPropertyRowMapper<LandAcquisition>(LandAcquisition.class));
			
		}catch(Exception e){ 
			e.printStackTrace();
			throw new Exception(e);
		}
		return objList;
	}

	@Override
	public List<LandAcquisition> getCoordinates(LandAcquisition obj) throws Exception {
	    List<LandAcquisition> objList = null;
	    try {
	        String chainageFrom = obj.getChainage_from();

	        if (chainageFrom == null || chainageFrom.trim().isEmpty()) {
	            return Collections.emptyList(); // return empty list instead of throwing
	        }

	        String qry = "select string_agg(chainages,',') as chainage_from," +
	                     " string_agg(latitude,',') as latitude," +
	                     " string_agg(longitude,',') as longitude " +
	                     " from chainages_master " +
	                     " where project_id='" + obj.getProject_id_fk() + "' " +
	                     " and id between (" +
	                     "    select min(id)-1 from chainages_master " +
	                     "    where project_id='" + obj.getProject_id_fk() + "' " +
	                     "    and chainages >= cast('" + chainageFrom + "' as decimal(18,2))" +
	                     " ) and (" +
	                     "    select min(id) from chainages_master " +
	                     "    where project_id='" + obj.getProject_id_fk() + "' " +
	                     "    and chainages >= cast('" + chainageFrom + "' as decimal(18,2))" +
	                     " )";

	        objList = jdbcTemplate.query(qry, new BeanPropertyRowMapper<>(LandAcquisition.class));

	    } catch (Exception e) { 
	        e.printStackTrace();
	        throw new Exception(e);
	    }
	    return objList;        
	}

	
	private String getChainageFrom(String chainage_from) {
		String chainagefrom = null;
		LandAcquisition dObj = null;
		try {
			String qry ="select string_agg(chainages,',') as chainage_from from chainages_master where id between (select min(id)-1 from chainages_master where chainages>=cast('"+chainage_from+"' as decimal(18,2))) and (select min(id) from chainages_master where chainages>=cast('"+chainage_from+"' as decimal(18,2)))";
			dObj = (LandAcquisition)jdbcTemplate.queryForObject(qry,  new BeanPropertyRowMapper<LandAcquisition>(LandAcquisition.class));
			chainagefrom = dObj.getChainage_from();
			return chainagefrom;
		}
		catch(Exception e){ 
			chainage_from = null;
			return chainagefrom;
		}
	}	

	private String getLatitude(String chainage_from, String chainage_to) {
		String Latitude = null;
		LandAcquisition dObj = null;
		try {
			String qry ="select string_agg(latitude,',') as latitude from chainages_master where id between (select min(id)-1 from chainages_master where chainages>=cast('"+chainage_from+"' as decimal(18,2))) and (select min(id) from chainages_master where chainages>=cast('"+chainage_from+"' as decimal(18,2)))";
			dObj = (LandAcquisition)jdbcTemplate.queryForObject(qry,  new BeanPropertyRowMapper<LandAcquisition>(LandAcquisition.class));
			Latitude = dObj.getLatitude();
			return Latitude;
		}
		catch(Exception e){ 
			Latitude = null;
			return Latitude;
		}
	}
	
	
	private String getLongitude(String chainage_from, String chainage_to) {
		String Longitude = null;
		LandAcquisition dObj = null;
		try {
			String qry ="select string_agg(longitude,',') as longitude from chainages_master where id between (select min(id)-1 from chainages_master where chainages>=cast('"+chainage_from+"' as decimal(18,2))) and (select min(id) from chainages_master where chainages>=cast('"+chainage_from+"' as decimal(18,2)))";
			dObj = (LandAcquisition)jdbcTemplate.queryForObject(qry,  new BeanPropertyRowMapper<LandAcquisition>(LandAcquisition.class));
			Longitude = dObj.getLongitude();
			return Longitude;
		}
		catch(Exception e){ 
			Longitude = null;
			return Longitude;
		}
	}

	@Override
	public List<LandAcquisition> getLandAcquisitionWorksList(LandAcquisition obj) throws Exception {
		List<LandAcquisition> objList = new ArrayList<>();

	    try {

	        String projectId = obj.getProject_id();
	        String category = obj.getCategory_fk();

	        if (projectId == null || projectId.trim().isEmpty()) {
	            return Collections.emptyList();
	        }

	        if (category == null || category.trim().isEmpty()) {
	            return Collections.emptyList();
	        }

	        String qry = "";

	        if ("PRIVATE".equalsIgnoreCase(category)) {

	            qry = "SELECT district, taluka, village, collector " +
	                  "FROM private_land " +
	                  "WHERE project_id = ?";

	        } else if ("GOVERNMENT".equalsIgnoreCase(category)) {

	            qry = "SELECT district, taluka, village, collector " +
	                  "FROM government_land " +
	                  "WHERE project_id = ?";

	        } else if ("FOREST".equalsIgnoreCase(category)) {

	            qry = "SELECT district, taluka, village, collector " +
	                  "FROM forest_land " +
	                  "WHERE project_id = ?";

	        } else {
	            return Collections.emptyList();
	        }

	        objList = jdbcTemplate.query(
	                qry,
	                new Object[]{projectId},
	                new BeanPropertyRowMapper<>(LandAcquisition.class)
	        );

	    } catch (Exception e) {
	        e.printStackTrace();
	        throw new Exception("Error fetching land acquisition works list", e);
	    }

	    return objList; 
	}

	@Override
	public List<LandAcquisition> getTalukaVillageCollectorList(LandAcquisition obj) throws Exception {

	    List<LandAcquisition> objList = new ArrayList<>();

	    try {

	        String projectId = obj.getProject_id();
	        String category = obj.getCategory_fk();

	        if (projectId == null || projectId.trim().isEmpty()) {
	            return Collections.emptyList();
	        }

	        if (category == null || category.trim().isEmpty()) {
	            return Collections.emptyList();
	        }

	        String qry = "";

	        if ("PRIVATE".equalsIgnoreCase(category)) {

	            qry =
	                "SELECT DISTINCT p.district, p.taluka, p.village, p.collector " +
	                "FROM private_land p " +
	                "INNER JOIN land_acquisition_process lap " +
	                "ON lap.la_id = p.la_id_fk " +
	                "WHERE lap.project_id = ?";

	        } else if ("GOVERNMENT".equalsIgnoreCase(category)) {

	            qry =
	                "SELECT DISTINCT g.district, g.taluka, g.village, g.collector " +
	                "FROM government_land g " +
	                "INNER JOIN land_acquisition_process lap " +
	                "ON lap.la_id = g.la_id_fk " +
	                "WHERE lap.project_id = ?";

	        } else if ("FOREST".equalsIgnoreCase(category)) {

	            qry =
	                "SELECT DISTINCT f.district, f.taluka, f.village, f.collector " +
	                "FROM forest_land f " +
	                "INNER JOIN land_acquisition_process lap " +
	                "ON lap.la_id = f.la_id_fk " +
	                "WHERE lap.project_id = ?";

	        } else {
	            return Collections.emptyList();
	        }

	        objList = jdbcTemplate.query(
	                qry,
	                new Object[]{projectId},
	                new BeanPropertyRowMapper<>(LandAcquisition.class)
	        );

	    } catch (Exception e) {
	        e.printStackTrace();
	        throw new Exception("Error fetching Taluka/Village/Collector list", e);
	    }

	    return objList;
	}
	
	@Override
	public List<LandAcquisition> getPrivateLandExportList(LandAcquisition dObj) throws Exception {
	    String sql = "SELECT li.la_id, li.project_id_fk, p.project_name, li.survey_number, li.special_feature, "
	        + "li.section, li.district, li.sub_division, li.village, li.taluka, "
	        + "sc.la_sub_category AS sub_category, li.chainage_from, li.chainage_to, "
	        + "li.area_of_plot, li.area_to_be_acquired, li.area_acquired, "
	        + "li.length_to_be_acquired, li.length_acquired, li.row_width, "
	        + "li.width_to_be_acquired, li.width_acquired, "
	        + "TO_CHAR(li.final_handover_date,'DD-MM-YYYY') AS final_handover_date, "
	        + "li.issue_id, li.land_category, "

	        // ── act-type flag: THIS drives which stage block below is populated ──
	        + "pla.private_act_type AS private_act_type, "

	        + "TO_CHAR(pla.proposal_submission,'DD-MM-YYYY') AS proposal_submission_private, "
	        + "TO_CHAR(pla.date_of_mutation,'DD-MM-YYYY') AS date_of_mutation, "
	        + "TO_CHAR(pla.date_of_possession,'DD-MM-YYYY') AS date_of_possession_private, "
	        + "TO_CHAR(pla.final_handover_date,'DD-MM-YYYY') AS final_handover_date_private, "

	        // ── Indian Railway Act stages (20A–20H) ──
	        + "TO_CHAR(pla.stage_20a_date,'DD-MM-YYYY') AS stage_20a_date, pla.stage_20a_status, pla.stage_20a_remarks, "
	        + "TO_CHAR(pla.stage_20b_date,'DD-MM-YYYY') AS stage_20b_date, pla.stage_20b_status, pla.stage_20b_remarks, "
	        + "TO_CHAR(pla.stage_20c_date,'DD-MM-YYYY') AS stage_20c_date, pla.stage_20c_status, pla.stage_20c_remarks, "
	        + "TO_CHAR(pla.stage_20d_date,'DD-MM-YYYY') AS stage_20d_date, pla.stage_20d_status, pla.stage_20d_remarks, "
	        + "TO_CHAR(pla.stage_20e_date,'DD-MM-YYYY') AS stage_20e_date, pla.stage_20e_status, pla.stage_20e_remarks, "
	        + "TO_CHAR(pla.stage_20f_date,'DD-MM-YYYY') AS stage_20f_date, pla.stage_20f_status, pla.stage_20f_remarks, "
	        + "TO_CHAR(pla.stage_20h_date,'DD-MM-YYYY') AS stage_20h_date, pla.stage_20h_status, pla.stage_20h_remarks, "

	        // ── RFCTLARR Act 2013 stages (11,15,19,21,23,25) — new, not in reference schema ──
	        + "TO_CHAR(pla.stage_11_date,'DD-MM-YYYY') AS stage_11_date, pla.stage_11_status, pla.stage_11_remarks, "
	        + "TO_CHAR(pla.stage_15_date,'DD-MM-YYYY') AS stage_15_date, pla.stage_15_status, pla.stage_15_remarks, "
	        + "TO_CHAR(pla.stage_19_date,'DD-MM-YYYY') AS stage_19_date, pla.stage_19_status, pla.stage_19_remarks, "
	        + "TO_CHAR(pla.stage_21_date,'DD-MM-YYYY') AS stage_21_date, pla.stage_21_status, pla.stage_21_remarks, "
	        + "TO_CHAR(pla.stage_23_date,'DD-MM-YYYY') AS stage_23_date, pla.stage_23_status, pla.stage_23_remarks, "
	        + "TO_CHAR(pla.stage_25_date,'DD-MM-YYYY') AS stage_25_date, pla.stage_25_status, pla.stage_25_remarks, "

	        + "TO_CHAR(pla.jm_fee_letter_received_date,'DD-MM-YYYY') AS jm_fee_letter_received_date, "
	        + "TO_CHAR(pla.jm_fee_paid_date,'DD-MM-YYYY') AS jm_fee_paid_date, "
	        + "TO_CHAR(pla.jm_start_date,'DD-MM-YYYY') AS jm_start_date, "
	        + "TO_CHAR(pla.jm_completion_date,'DD-MM-YYYY') AS jm_completion_date, "
	        + "TO_CHAR(pla.jm_sheet_date_to_cala,'DD-MM-YYYY') AS jm_sheet_date_to_sdo, "
	        + "pla.jm_remarks, pla.jm_approval, "
	        + "TO_CHAR(pla.structure_survey,'DD-MM-YYYY') AS structure_survey, "
	        + "TO_CHAR(pla.structure_valuation,'DD-MM-YYYY') AS structure_valuation, "
	        + "pla.structure_valuation_status AS structure_Valuation_Status, "
	        + "TO_CHAR(pla.borewell_survey,'DD-MM-YYYY') AS borewell_survey, "
	        + "TO_CHAR(pla.borewell_valuation,'DD-MM-YYYY') AS borewell_valuation, "
	        + "pla.borewell_valuation_status AS borewell_Valuation_Status, "
	        + "TO_CHAR(pla.rfp_to_adtp,'DD-MM-YYYY') AS date_of_rfp_to_adtp, "
	        + "TO_CHAR(pla.date_of_rate_fixation_of_land,'DD-MM-YYYY') AS date_of_rate_fixation_of_land, "
	        + "TO_CHAR(pla.cala_demand_for_payment,'DD-MM-YYYY') AS CALA_Demand_For_Payment_date, "
	        + "TO_CHAR(pla.date_of_payment_approval,'DD-MM-YYYY') AS date_of_approval_for_payment, "
	        + "pla.valuation_remarks, pla.valuation_issues, "
	        + "pla.name_of_the_owner, pla.unit_land_rate, "
	        + "pla.structure_compensation, pla.borewell_compensation, pla.land_compensation, "
	        + "pla.land_interest, pla.interest, pla.multiplier, "
	        + "pla.combined_compensation, pla.solatium, pla.total_compensation, "
	        + "pla.compensation_remarks, "
	        + "TO_CHAR(pla.consent_from_owner,'DD-MM-YYYY') AS co_valuation_date, "
	        + "TO_CHAR(pla.legal_search_report,'DD-MM-YYYY') AS lg_valuation_date, "
	        + "TO_CHAR(pla.registration,'DD-MM-YYYY') AS rt_valuation_date "

	        + "FROM la_land_identification li "
	        + "LEFT JOIN la_private_land_acquisition pla ON pla.la_id_fk = li.la_id "
	        + "LEFT JOIN la_sub_category sc ON sc.id = li.la_sub_category_fk "
	        + "LEFT JOIN project p ON p.project_id = li.project_id_fk "
	        + "WHERE li.category_fk = 'Private'";

	    List<Object> params = new ArrayList<>();
	    if (dObj != null && !StringUtils.isEmpty(dObj.getProject_id_fk())) {
	        sql += " AND li.project_id_fk = ?";
	        params.add(dObj.getProject_id_fk());
	    }
	    if (dObj != null && !StringUtils.isEmpty(dObj.getVillage())) {
	        sql += " AND li.village = ?";
	        params.add(dObj.getVillage());
	    }
	    if (dObj != null && !StringUtils.isEmpty(dObj.getSub_category_of_land())) {
	        sql += " AND sc.la_sub_category = ?";
	        params.add(dObj.getSub_category_of_land());
	    }
	    if (dObj != null && !StringUtils.isEmpty(dObj.getLa_land_status_fk())) {
	        sql += " AND li.la_land_status_fk = ?";
	        params.add(dObj.getLa_land_status_fk());
	    }
	    if (dObj != null && !StringUtils.isEmpty(dObj.getSearchStr())) {
	        sql += " AND (li.project_id_fk ILIKE ? OR li.survey_number ILIKE ? OR li.village ILIKE ? OR sc.la_sub_category ILIKE ? OR li.area_of_plot::text ILIKE ?)";
	        String s = "%" + dObj.getSearchStr() + "%";
	        params.add(s); params.add(s); params.add(s); params.add(s); params.add(s);
	    }

	    return jdbcTemplate.query(sql, params.toArray(), new BeanPropertyRowMapper<>(LandAcquisition.class));
	}

	@Override
	public List<TreeRow> getPrivateTreesExportList(LandAcquisition dObj) throws Exception {
	    String sql = "SELECT li.la_id, li.project_id_fk, p.project_name, li.survey_number, "
	        + "pt.tree_type, "
	        + "TO_CHAR(pt.tree_survey,'DD-MM-YYYY') AS tree_survey, "
	        + "TO_CHAR(pt.tree_valuation,'DD-MM-YYYY') AS tree_valuation, "
	        + "pt.no_of_trees, pt.tree_valuation_status, "
	        + "pt.unit_rate_of_trees, pt.trees_compensation "
	        + "FROM private_land_trees pt "
	        + "INNER JOIN la_private_land_acquisition pla ON pla.id = pt.private_land_fk "
	        + "INNER JOIN la_land_identification li ON li.la_id = pla.la_id_fk "
	        + "LEFT JOIN project p ON p.project_id = li.project_id_fk "
	        + "WHERE li.category_fk = 'Private'";

	    List<Object> params = new ArrayList<>();
	    if (dObj != null && !StringUtils.isEmpty(dObj.getProject_id_fk())) {
	        sql += " AND li.project_id_fk = ?";
	        params.add(dObj.getProject_id_fk());
	    }
	    if (dObj != null && !StringUtils.isEmpty(dObj.getVillage())) {
	        sql += " AND li.village = ?";
	        params.add(dObj.getVillage());
	    }

	    try {
	        return jdbcTemplate.query(sql, params.toArray(), new BeanPropertyRowMapper<>(TreeRow.class));
	    } catch (Exception e) {
	        throw new Exception(e);
	    }
	}

	@Override
	public List<LandAcquisition> getGovernmentLandExportList(LandAcquisition dObj) throws Exception {
	    String sql = "SELECT li.la_id, li.project_id_fk, p.project_name, li.survey_number, li.special_feature, "
	        + "li.section, li.district, li.sub_division, li.village, li.taluka, "
	        + "sc.la_sub_category AS sub_category, li.chainage_from, li.chainage_to, "
	        + "li.area_of_plot, li.area_to_be_acquired, li.area_acquired, "
	        + "li.length_to_be_acquired, li.length_acquired, li.row_width, "
	        + "li.width_to_be_acquired, li.width_acquired, "
	        + "TO_CHAR(li.final_handover_date,'DD-MM-YYYY') AS final_handover_date, "
	        + "li.issue_id, li.land_category, "
	        + "TO_CHAR(gla.proposal_submission,'DD-MM-YYYY') AS proposalSubmission_date, "
	        + "TO_CHAR(gla.noc,'DD-MM-YYYY') AS NOC_date, "
	        + "TO_CHAR(gla.valuation_date,'DD-MM-YYYY') AS valuation_date_govt, "
	        + "gla.valuation_amount AS valuation_amount_govt, "
	        + "TO_CHAR(gla.approval_for_payment,'DD-MM-YYYY') AS Payment_Approval_date, "
	        + "TO_CHAR(gla.payment_date,'DD-MM-YYYY') AS Payment_date_govt, "
	        + "gla.payment_amount AS Amount_Paid_govt, "
	        + "TO_CHAR(gla.transfer,'DD-MM-YYYY') AS Transfer_date "
	        + "FROM la_land_identification li "
	        + "LEFT JOIN la_government_land_acquisition gla ON gla.la_id_fk = li.la_id "
	        + "LEFT JOIN la_sub_category sc ON sc.id = li.la_sub_category_fk "
	        + "LEFT JOIN project p ON p.project_id = li.project_id_fk "
	        + "WHERE li.category_fk = 'Government'";

	    List<Object> params = new ArrayList<>();
	    if (dObj != null && !StringUtils.isEmpty(dObj.getProject_id_fk())) { sql += " AND li.project_id_fk = ?"; params.add(dObj.getProject_id_fk()); }
	    if (dObj != null && !StringUtils.isEmpty(dObj.getVillage())) { sql += " AND li.village = ?"; params.add(dObj.getVillage()); }
	    if (dObj != null && !StringUtils.isEmpty(dObj.getSub_category_of_land())) { sql += " AND sc.la_sub_category = ?"; params.add(dObj.getSub_category_of_land()); }
	    if (dObj != null && !StringUtils.isEmpty(dObj.getLa_land_status_fk())) { sql += " AND li.la_land_status_fk = ?"; params.add(dObj.getLa_land_status_fk()); }
	    if (dObj != null && !StringUtils.isEmpty(dObj.getSearchStr())) {
	        sql += " AND (li.project_id_fk ILIKE ? OR li.survey_number ILIKE ? OR li.village ILIKE ? OR sc.la_sub_category ILIKE ? OR li.area_of_plot::text ILIKE ?)";
	        String s = "%" + dObj.getSearchStr() + "%";
	        params.add(s); params.add(s); params.add(s); params.add(s); params.add(s);
	    }

	    return jdbcTemplate.query(sql, params.toArray(), new BeanPropertyRowMapper<>(LandAcquisition.class));
	}

	@Override
	public List<LandAcquisition> getForestLandExportList(LandAcquisition dObj) throws Exception {
	    String sql = "SELECT li.la_id, li.project_id_fk, p.project_name, li.survey_number, li.special_feature, "
	        + "li.section, li.district, li.sub_division, li.village, li.taluka, "
	        + "sc.la_sub_category AS sub_category, li.chainage_from, li.chainage_to, "
	        + "li.area_of_plot, li.area_to_be_acquired, li.area_acquired, "
	        + "li.length_to_be_acquired, li.length_acquired, li.row_width, "
	        + "li.width_to_be_acquired, li.width_acquired, "
	        + "TO_CHAR(li.final_handover_date,'DD-MM-YYYY') AS final_handover_date, "
	        + "li.issue_id, li.land_category, "
	        + "TO_CHAR(fla.proposal_submission,'DD-MM-YYYY') AS proposal_submission_date, "
	        + "fla.submission_to_dy_cfo AS STD_date, "
	        + "fla.submission_to_ccf AS stc_date, "
	        + "fla.submission_to_nodal_officer AS STN_date, "
	        + "fla.submission_to_revenue_secretary_mantralaya AS STR_date, "
	        + "TO_CHAR(fla.transfer,'DD-MM-YYYY') AS TR_date, "
	        + "fla.regional_office_submission AS ROB_date, "
	        + "fla.regional_office_approval AS RO_date, "
	        + "fla.valuation_by_cfo AS CFO_valuation_date, "
	        + "fla.valuation_amount AS valuation_amount_forest, "
	        + "fla.verification AS verification_date, "
	        + "fla.clearance AS clearance_date, "
	        + "TO_CHAR(fla.payment_date,'DD-MM-YYYY') AS Payment_date_forest, "
	        + "fla.payment AS payment_amount_forest, "        
	        + "fla.possession AS Possession_date_forest " 
	        + "FROM la_land_identification li "
	        + "LEFT JOIN la_forest_land_acquisition fla ON fla.la_id_fk = li.la_id "
	        + "LEFT JOIN la_sub_category sc ON sc.id = li.la_sub_category_fk "
	        + "LEFT JOIN project p ON p.project_id = li.project_id_fk "
	        + "WHERE li.category_fk = 'Forest'";

	    List<Object> params = new ArrayList<>();
	    if (dObj != null && !StringUtils.isEmpty(dObj.getProject_id_fk())) { sql += " AND li.project_id_fk = ?"; params.add(dObj.getProject_id_fk()); }
	    if (dObj != null && !StringUtils.isEmpty(dObj.getVillage())) { sql += " AND li.village = ?"; params.add(dObj.getVillage()); }
	    if (dObj != null && !StringUtils.isEmpty(dObj.getSub_category_of_land())) { sql += " AND sc.la_sub_category = ?"; params.add(dObj.getSub_category_of_land()); }
	    if (dObj != null && !StringUtils.isEmpty(dObj.getLa_land_status_fk())) { sql += " AND li.la_land_status_fk = ?"; params.add(dObj.getLa_land_status_fk()); }
	    if (dObj != null && !StringUtils.isEmpty(dObj.getSearchStr())) {
	        sql += " AND (li.project_id_fk ILIKE ? OR li.survey_number ILIKE ? OR li.village ILIKE ? OR sc.la_sub_category ILIKE ? OR li.area_of_plot::text ILIKE ?)";
	        String s = "%" + dObj.getSearchStr() + "%";
	        params.add(s); params.add(s); params.add(s); params.add(s); params.add(s);
	    }

	    return jdbcTemplate.query(sql, params.toArray(), new BeanPropertyRowMapper<>(LandAcquisition.class));
	}

	@Override
	public List<LandAcquisition> getLandProcessProjectsList(LandAcquisition obj) throws Exception {
		List<LandAcquisition> objsList = new ArrayList<LandAcquisition>();
		try {
			String qry = "select distinct us.project_id,project_name "
					+ "from land_acquisition_process p "
					+ "left join project us on p.project_id = us.project_id   "
					+ "where us.project_id is not null ";
				
					
			int arrSize = 0;
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id())) {
				qry = qry + "and us.project_id = ? ";
				arrSize++;
			}
			
			Object[] pValues = new Object[arrSize];
			
			int i = 0;
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id())) {
				pValues[i++] = obj.getProject_id();
			}	
	
			
			objsList = jdbcTemplate.query( qry, pValues, new BeanPropertyRowMapper<LandAcquisition>(LandAcquisition.class));
			
		}catch(Exception e){ 
			e.printStackTrace();
			throw new Exception(e);
		}
		return objsList;
	}

	@Override
	public int getTotalLARecords(LandAcquisition obj, String searchParameter) throws Exception {
		int totalRecords = 0;
		try {
			String qry ="  ";
			int arrSize = 0;
			
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getLa_land_status_fk())) {
				qry = qry + " and la_land_status_fk = ? ";
				arrSize++;
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				qry = qry + " and li.project_id_fk = ? ";
				arrSize++;
			}	
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getVillage())) {
				qry = qry + " and village = ? ";
				arrSize++;
			}	
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getType_of_land())) {
				qry = qry + " and c.la_category = ? ";
				arrSize++;
			}	
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getSub_category_of_land())) {
				qry = qry + " and sc.la_sub_category = ? ";
				arrSize++;
			}	
			if(!StringUtils.isEmpty(obj) &&  !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
				qry = qry + " and le.executive_user_id_fk = ? ";
				arrSize++;
			}
			if(!StringUtils.isEmpty(searchParameter)) {
				qry = qry + " and (li.project_id_fk like ? or survey_number like ? or village like ?"
						+ " or c.la_category like ? or sc.la_sub_category like ? or area_of_plot like ?)";
				arrSize++;
				arrSize++;
				arrSize++;
				arrSize++;
				arrSize++;
				arrSize++;
			}	
			
			Object[] pValues = new Object[arrSize];
			int i = 0;
			
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getLa_land_status_fk())) {
				pValues[i++] = obj.getLa_land_status_fk();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				pValues[i++] = obj.getProject_id_fk();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getVillage())) {
				pValues[i++] = obj.getVillage();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getType_of_land())) {
				pValues[i++] = obj.getType_of_land();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getSub_category_of_land())) {
				pValues[i++] = obj.getSub_category_of_land();
			}
			if(!StringUtils.isEmpty(obj) &&  !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
				pValues[i++] = obj.getUser_id();
			}
			if(!StringUtils.isEmpty(searchParameter)) {
				pValues[i++] = "%"+searchParameter+"%";
				pValues[i++] = "%"+searchParameter+"%";
				pValues[i++] = "%"+searchParameter+"%";
				pValues[i++] = "%"+searchParameter+"%";
				pValues[i++] = "%"+searchParameter+"%";
				pValues[i++] = "%"+searchParameter+"%";
				pValues[i++] = "%"+searchParameter+"%";
			}
			
			totalRecords = jdbcTemplate.queryForObject( qry,pValues,Integer.class);

		}catch(Exception e){ 
			throw new Exception(e);
		}
		return totalRecords;
	}
	
	@Override
	public List<LandAcquisition> getLandAcquisitionProcessList(LandAcquisition obj, int startIndex, int offset,String searchParameter) throws Exception {
		List<LandAcquisition> objsList = null;
		try {
			String qry ="select distinct la_id,survey_number,li.remarks,li.area_to_be_acquired,li.area_acquired,li.category_fk as type_of_land,li.la_land_status_fk,li.project_id_fk,li.project_id_fk,p.project_name,ISNULL(li.category_fk,c.la_category) as type_of_land ,sc.la_sub_category as sub_category_of_land, village_id,la_sub_category_fk,village,area_of_plot  as area_of_plot,modified_by,FORMAT(modified_date,'dd-MM-yyyy') as modified_date " + 
					" from la_land_identification li "  
					+ "left join land_executives le on li.project_id_fk = le.project_id_fk  "+
					"left join project p on li.project_id_fk = p.project_id "
					+"left join la_sub_category sc on li.la_sub_category_fk = sc.id "
					+"left join la_category c on sc.la_category_fk = c.la_category "
					+"where  c.la_category is not null and c.la_category <> '' and la_id is not null  ";
			int arrSize = 0;
			
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getLa_land_status_fk())) {
				qry = qry + " and la_land_status_fk = ? ";
				arrSize++;
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				qry = qry + " and li.project_id_fk = ? ";
				arrSize++;
			}	
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getVillage())) {
				qry = qry + " and village = ? ";
				arrSize++;
			}	
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getType_of_land())) {
				qry = qry + " and c.la_category = ? ";
				arrSize++;
			}	
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getSub_category_of_land())) {
				qry = qry + " and sc.la_sub_category = ? ";
				arrSize++;
			}	
			if(!StringUtils.isEmpty(obj) &&  !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
				qry = qry + " and le.executive_user_id_fk = ? ";
				arrSize++;
			}
			if(!StringUtils.isEmpty(searchParameter)) {
				qry = qry + " and (li.project_id_fk like ? or  survey_number like ? or village like ?"
						+ " or c.la_category like ? or sc.la_sub_category like ? or area_of_plot like ?)";
				arrSize++;
				arrSize++;
				arrSize++;
				arrSize++;
				arrSize++;
				arrSize++;
			}	
			
			if(!StringUtils.isEmpty(startIndex) && !StringUtils.isEmpty(offset)) {
				qry = qry + " ORDER BY la_id ASC offset ? rows  fetch next ? rows only";
				arrSize++;
				arrSize++;
			}	

			Object[] pValues = new Object[arrSize];
			int i = 0;
			
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getLa_land_status_fk())) {
				pValues[i++] = obj.getLa_land_status_fk();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				pValues[i++] = obj.getProject_id_fk();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getVillage())) {
				pValues[i++] = obj.getVillage();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getType_of_land())) {
				pValues[i++] = obj.getType_of_land();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getSub_category_of_land())) {
				pValues[i++] = obj.getSub_category_of_land();
			}
			if(!StringUtils.isEmpty(obj) &&  !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
				pValues[i++] = obj.getUser_id();
			}
			if(!StringUtils.isEmpty(searchParameter)) {
				pValues[i++] = "%"+searchParameter+"%";
				pValues[i++] = "%"+searchParameter+"%";
				pValues[i++] = "%"+searchParameter+"%";
				pValues[i++] = "%"+searchParameter+"%";
				pValues[i++] = "%"+searchParameter+"%";
				pValues[i++] = "%"+searchParameter+"%";
			}
			if(!StringUtils.isEmpty(startIndex) && !StringUtils.isEmpty(offset)) {
				pValues[i++] = startIndex;
				pValues[i++] = offset;
			}
			
		    objsList = jdbcTemplate.query( qry,pValues, new BeanPropertyRowMapper<LandAcquisition>(LandAcquisition.class));

		}catch(Exception e){ 
			e.printStackTrace();
			throw new Exception(e);
		}
		return objsList;
	}

	/*
	 * @Override public LandAcquisitionProcess
	 * getLandAcquisitionProcessForm(LandAcquisitionProcess obj) {
	 * 
	 * LandAcquisitionProcess result = null;
	 * 
	 * String sql = "SELECT * FROM land_acquisition_process WHERE id = ?";
	 * 
	 * try (Connection con = dataSource.getConnection(); PreparedStatement ps =
	 * con.prepareStatement(sql)) {
	 * 
	 * ps.setLong(1, obj.getId());
	 * 
	 * ResultSet rs = ps.executeQuery();
	 * 
	 * if (rs.next()) { result = new LandAcquisitionProcess();
	 * 
	 * result.setId(rs.getLong("id")); result.setLapId(rs.getString("la_id"));
	 * result.setProjectId(rs.getString("project_id"));
	 * result.setStatus(rs.getString("status"));
	 * 
	 * // Railway project declaration
	 * result.setSubmissionOfProposalToGM(rs.getString(
	 * "submission_of_proposal_to_GM"));
	 * result.setApprovalOfGM(rs.getString("approval_of_GM"));
	 * result.setDraftLetterToConForApprovalRP(rs.getString(
	 * "draft_letter_to_con_for_approval_rp"));
	 * result.setDateOfApprovalOfConstructionRP(rs.getString(
	 * "date_of_approval_of_construction_rp"));
	 * result.setDateOfUploadingOfGazetteNotificationRP(rs.getString(
	 * "date_of_uploading_of_gazette_notification_rp"));
	 * result.setPublicationInGazetteRP(rs.getString("publication_in_gazette_rp"));
	 * 
	 * // Nomination of competent authority
	 * result.setDateOfProposalToDCForNomination(rs.getString(
	 * "date_of_proposal_to_DC_for_nomination"));
	 * result.setDateOfNominationOfCompetentAuthority(rs.getString(
	 * "date_of_nomination_of_competent_authority"));
	 * result.setDraftLetterToConForApprovalCA(rs.getString(
	 * "draft_letter_to_con_for_approval_ca"));
	 * result.setDateOfApprovalOfConstructionCA(rs.getString(
	 * "date_of_approval_of_construction_ca"));
	 * result.setDateOfUploadingOfGazetteNotificationCA(rs.getString(
	 * "date_of_uploading_of_gazette_notification_ca"));
	 * result.setPublicationInGazetteCA(rs.getString("publication_in_gazette_ca"));
	 * 
	 * result.setLaFileType(rs.getString("la_file_type"));
	 * 
	 * // ================= CHILD TABLES =================
	 * 
	 * // Private Land List<PrivateLand> privateList = new ArrayList<>(); String
	 * sqlPrivate = "SELECT * FROM private_land WHERE la_id_fk = ?"; try
	 * (PreparedStatement psPrivate = con.prepareStatement(sqlPrivate)) {
	 * psPrivate.setString(1, String.valueOf(result.getLapId())); ResultSet
	 * rsPrivate = psPrivate.executeQuery(); while (rsPrivate.next()) { PrivateLand
	 * pl = new PrivateLand(); pl.setId(rsPrivate.getString("id"));
	 * pl.setLaIdFk(rsPrivate.getString("la_id_fk"));
	 * pl.setDistrict(rsPrivate.getString("district"));
	 * pl.setTaluka(rsPrivate.getString("taluka"));
	 * pl.setVillage(rsPrivate.getString("village"));
	 * pl.setCollector(rsPrivate.getString("collector"));
	 * pl.setAreaRequired(rsPrivate.getString("area_required")); // corrected
	 * pl.setChainageFrom(rsPrivate.getString("chainage_from"));
	 * pl.setChainageTo(rsPrivate.getString("chainage_to"));
	 * pl.setSurveyNumbers(rsPrivate.getString("survey_numbers")); // corrected
	 * pl.setSubmissionOfProposal(rsPrivate.getString("submission_of_proposal")); //
	 * corrected
	 * pl.setNotificationUnder20A(rsPrivate.getString("notification_under_20a"));
	 * pl.setNotificationUnder20E(rsPrivate.getString("notification_under_20e"));
	 * pl.setJmMeasurement(rsPrivate.getString("jm_measurement"));
	 * pl.setAcquisitionUnder20F(rsPrivate.getString("acquisition_under_20f"));
	 * pl.setGrievanceSurveyNos(rsPrivate.getString("grievance_survey_nos"));
	 * privateList.add(pl); } } result.setPrivateLands(privateList);
	 * 
	 * 
	 * // Government Land List<GovernmentLand> governmentList = new ArrayList<>();
	 * String sqlGovernment = "SELECT * FROM government_land WHERE la_id_fk = ?";
	 * try (PreparedStatement psGov = con.prepareStatement(sqlGovernment)) {
	 * psGov.setString(1, String.valueOf(result.getLapId())); ResultSet rsGov =
	 * psGov.executeQuery(); while (rsGov.next()) { GovernmentLand gl = new
	 * GovernmentLand(); gl.setId(rsGov.getString("id"));
	 * gl.setLaIdFk(rsGov.getString("la_id_fk"));
	 * gl.setDistrict(rsGov.getString("district"));
	 * gl.setTaluka(rsGov.getString("taluka"));
	 * gl.setVillage(rsGov.getString("village"));
	 * gl.setCollector(rsGov.getString("collector"));
	 * gl.setAgency(rsGov.getString("agency"));
	 * gl.setAreaRequired(rsGov.getString("area_required")); // corrected
	 * gl.setChainageFrom(rsGov.getString("chainage_from")); // assuming this maps
	 * to chainageFrom gl.setChainageTo(rsGov.getString("chainage_to")); // assuming
	 * this maps to chainageTo gl.setSurveyNumbers(rsGov.getString("survey_no")); //
	 * corrected gl.setProposalSubmission(rsGov.getString("proposal_submission"));
	 * // corrected gl.setLetterOfPayment(rsGov.getString("letter_of_payment")); //
	 * corrected gl.setAmountDemanded(rsGov.getDouble("amount_demanded")); //
	 * corrected gl.setNoc(rsGov.getString("noc")); // corrected
	 * gl.setValuationDate(rsGov.getString("valuation_date")); // corrected
	 * gl.setPayment(rsGov.getDouble("payment")); // corrected
	 * gl.setPaymentDate(rsGov.getString("payment_date")); // corrected
	 * gl.setLandTransfer(rsGov.getString("land_transfer")); // corrected
	 * governmentList.add(gl); } } result.setGovernmentLands(governmentList);
	 * 
	 * 
	 * // Forest Land List<ForestLand> forestList = new ArrayList<>(); String
	 * sqlForest = "SELECT * FROM forest_land WHERE la_id_fk = ?"; try
	 * (PreparedStatement psForest = con.prepareStatement(sqlForest)) {
	 * psForest.setString(1, String.valueOf(result.getLapId())); ResultSet rsForest
	 * = psForest.executeQuery(); while (rsForest.next()) { ForestLand fl = new
	 * ForestLand(); fl.setId(rsForest.getString("id"));
	 * fl.setLaIdFk(rsForest.getString("la_id_fk"));
	 * fl.setDistrict(rsForest.getString("district"));
	 * fl.setTaluka(rsForest.getString("taluka"));
	 * fl.setVillage(rsForest.getString("village"));
	 * fl.setCollector(rsForest.getString("collector"));
	 * fl.setAreaRequired(rsForest.getString("area_required")); // maps to
	 * areaRequired fl.setChainageFrom(rsForest.getString("chainage_from")); // maps
	 * to chainageFrom fl.setChainageTo(rsForest.getString("chainage_to")); // maps
	 * to chainageTo
	 * fl.setSubmissionOfProposal(rsForest.getString("submission_of_proposal")); //
	 * maps to submissionOfProposal
	 * fl.setPhysicalVerification(rsForest.getString("physical_verification")); //
	 * maps to physicalVerification
	 * fl.setFirstStageClearance(rsForest.getString("first_stage_clearance")); //
	 * maps to firstStageClearance fl.setValuation(rsForest.getDouble("valuation"));
	 * // maps to valuation fl.setPayment(rsForest.getDouble("payment")); // maps to
	 * payment fl.setPaymentDate(rsForest.getString("payment_date")); // maps to
	 * paymentDate fl.setPossession(rsForest.getString("possession")); // maps to
	 * possession forestList.add(fl); } } result.setForestLands(forestList); }
	 * 
	 * } catch (Exception e) { e.printStackTrace(); }
	 * 
	 * return result; }
	 */


	@Override
	public List<LandAcquisitionProcess> getLandProcessProjectsList(LandAcquisitionProcess obj) throws Exception {
	    List<LandAcquisitionProcess> list = new ArrayList<>();

	    String sql = "SELECT DISTINCT p.project_id, p.project_name " +
	                 "FROM project p " +
	                 "INNER JOIN land_acquisition_process l ON p.project_id = l.project_id " +
	                 "ORDER BY p.project_id";

	    try (Connection con = dataSource.getConnection();
	         PreparedStatement ps = con.prepareStatement(sql)) {

	        ResultSet rs = ps.executeQuery();
	        while (rs.next()) {
	            LandAcquisitionProcess dto = new LandAcquisitionProcess();
	            dto.setProject_id(rs.getString("project_id"));
	            dto.setProject_name(rs.getString("project_name"));
	            list.add(dto);
	        }

	    } catch (Exception e) {
	        e.printStackTrace();
	        throw e;
	    }

	    return list;
	}




}