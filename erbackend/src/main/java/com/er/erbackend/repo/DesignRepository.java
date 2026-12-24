package com.er.erbackend.repo;

import java.io.File;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.text.DateFormat;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Date;
import java.util.List;
import java.util.Map;
import java.sql.Types;

import javax.sql.DataSource;

import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.apache.poi.ss.usermodel.DataFormatter;
import org.apache.poi.xssf.usermodel.XSSFRow;
import org.apache.poi.xssf.usermodel.XSSFSheet;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.BatchPreparedStatementSetter;
import org.springframework.jdbc.core.BeanPropertyRowMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.PreparedStatementCreator;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.namedparam.BeanPropertySqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.TransactionStatus;
import org.springframework.transaction.support.DefaultTransactionDefinition;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.jdbc.core.namedparam.SqlParameterSource;
import org.springframework.jdbc.datasource.DataSourceTransactionManager;

import com.er.erbackend.DTO.Design;
import com.er.erbackend.DTO.FormHistory;
import com.er.erbackend.DTO.Messages;
import com.er.erbackend.DTO.RevisionCheckDTO;
import com.er.erbackend.common.CommonConstants;
import com.er.erbackend.common.CommonConstants2;
import com.er.erbackend.common.CommonMethods;
import com.er.erbackend.common.DBConnectionHandler;
import com.er.erbackend.common.DateParser;
import com.er.erbackend.common.FileUploads;
@Repository
public class DesignRepository implements IDesignRepo {
		
		@Autowired
		DataSource dataSource;
		
		@Value("${design.folder.path}")
		private String designFolderPath;
		
		@Autowired
		JdbcTemplate jdbcTemplate ;
		
		@Autowired
		DataSourceTransactionManager transactionManager;
		
		@Autowired
		FormsHistoryDao formsHistoryDao;
		
		@Override
		public List<Design> getDesigns(Design obj)throws Exception{
			List<Design> objsList = null;
			try {
				String qry = "select design_id,d.project_id_fk,d.structure_type_fk,d.structure_id_fk,d.approving_railway,d.approval_authority_fk,c.contract_name, " +
					    "c.contract_short_name,d.contract_id_fk,d.department_id_fk,COALESCE(d.consultant_contract_id_fk,'') as consultant_contract_id_fk,COALESCE(d.proof_consultant_contract_id_fk,'') as proof_consultant_contract_id_fk,d.hod,d.dy_hod,d.prepared_by_id_fk,d.structure_type_fk, " +
					    "d.drawing_type_fk,d.contractor_drawing_no,d.mrvc_drawing_no,d.division_drawing_no,d.hq_drawing_no,d.drawing_title,TO_CHAR(d.required_date,'DD-MM-YYYY') AS required_date,  " +
					    "TO_CHAR(d.gfc_released,'DD-MM-YYYY') AS gfc_released,d.remarks,(case when (SELECT count(dss.submitted_date) FROM design_status dss  " +
					    "where dss.submitted_date = max(ds.submitted_date)) > 1 then  (SELECT submssion_purpose FROM design_status dss where max(ds.id) = dss.id )  " +
					    "else (SELECT submssion_purpose FROM design_status dss where dss.submitted_date = max(ds.submitted_date)) end) as submission_purpose, " +
					    "(case when (SELECT count(dss.submitted_date) FROM design_status dss where dss.submitted_date = max(ds.submitted_date)) > 1 then   " +
					    "(SELECT stage_fk FROM design_status dss where max(ds.id) = dss.id  ) else (SELECT stage_fk FROM design_status dss where dss.submitted_date = max(ds.submitted_date)) end) as stage_fk, " +
					    "(case when (SELECT count(dss.submitted_date) FROM design_status dss where dss.submitted_date = max(ds.submitted_date)) > 1 then   " +
					    "(SELECT submitted_by FROM design_status dss where max(ds.id) = dss.id ) else (SELECT submitted_by FROM design_status dss where dss.submitted_date = max(ds.submitted_date)) end) as submitted_by, " +
					    "(case when (SELECT count(dss.submitted_date) FROM design_status dss where dss.submitted_date = max(ds.submitted_date)) > 1 then   " +
					    "(SELECT submitted_to FROM design_status dss where max(ds.id) = dss.id) else (SELECT submitted_to FROM design_status dss  " +
					    "where dss.submitted_date = max(ds.submitted_date)) end) as submitted_to ,TO_CHAR(max(ds.submitted_date) ,'DD-MM-YYYY') AS submitted_date,  " +
					    "TO_CHAR(required_date ,'DD-MM-YYYY') AS required_date ,u.user_name,u.designation as hod_designation,u1.user_name,u1.designation as dy_hod_designation, " +
					    "dt.department_name ,COALESCE(c1.contract_short_name,'') as consult_contarct, COALESCE(c2.contract_short_name,'') as proof_consult_contarct,component,design_seq_id,\"3pvc\" as threepvc   " +
					    "from design d " +
					    "LEFT OUTER JOIN contract c ON d.contract_id_fk = c.contract_id " +
					    "LEFT OUTER JOIN contract c1 ON d.consultant_contract_id_fk = c1.contract_id " +
					    "LEFT OUTER JOIN contract c2 ON d.proof_consultant_contract_id_fk = c2.contract_id " +
					    "LEFT OUTER JOIN project p  ON d.project_id_fk  =  p.project_id " +
					    "left outer join \"user\" u  ON d.hod  =  u.user_id " +
					    "left outer join \"user\" u1  ON d.dy_hod  =  u1.user_id " +
					    "LEFT OUTER JOIN department dt  ON d.department_id_fk  =  dt.department " +
					    "left join design_status ds on d.design_id = ds.design_id_fk  where design_id is not null ";
					
				int arrSize = 0;
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
					qry = qry + " and d.project_id_fk = ?";
					arrSize++;
				}	
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {
					qry = qry + " and contract_id_fk = ?";
					arrSize++;
				}	
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_id_fk())) {
					qry = qry + " and department_id_fk = ?";
					arrSize++;
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getHod())) {
					qry = qry + " and hod = ?";
					arrSize++;
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStructure_type_fk())) {
					qry = qry + " and structure_type_fk = ?";
					arrSize++;
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDrawing_type_fk())) {
					qry = qry + " and drawing_type_fk = ?";
					arrSize++;
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getSearchStr())) {
					qry = qry + " and (contract_id_fk like ? or c.contract_short_name like ? or d.drawing_title like ? or d.structure_type_fk like ?"
							+ " or drawing_type_fk like ? or d.contractor_drawing_no like ? or d.mrvc_drawing_no like ? or d.division_drawing_no like ? or d.hq_drawing_no like ? or d.design_seq_id like ?)";
					arrSize++;
					arrSize++;
					arrSize++;
					arrSize++;
					arrSize++;
					arrSize++;
					arrSize++;
					arrSize++;
					arrSize++;
					arrSize++;
				}
				
				qry = qry + " group by design_id,d.project_id_fk,d.structure_type_fk,d.structure_id_fk, " + 
						"d.approving_railway,d.approval_authority_fk,c.contract_name,c.contract_short_name,d.contract_id_fk,d.department_id_fk,d.consultant_contract_id_fk,d.proof_consultant_contract_id_fk,d.hod,d.dy_hod,d.prepared_by_id_fk,d.structure_type_fk, " + 
						"d.drawing_type_fk,d.contractor_drawing_no,d.mrvc_drawing_no,d.division_drawing_no,d.hq_drawing_no,d.drawing_title,FORMAT(d.required_date,'dd-MM-yyyy'),FORMAT(d.gfc_released,'dd-MM-yyyy'),d.remarks, " + 
						"u.user_name,u.designation,u1.user_name,u1.designation,dt.department_name,c1.contract_short_name,c2.contract_short_name,component,design_seq_id,\"3pvc\" ";
				Object[] pValues = new Object[arrSize];
				int i = 0;
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
					pValues[i++] = obj.getProject_id_fk();
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {
					pValues[i++] = obj.getContract_id_fk();
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_id_fk())) {
					pValues[i++] = obj.getDepartment_id_fk();
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getHod())) {
					pValues[i++] = obj.getHod();
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStructure_type_fk())) {
					pValues[i++] = obj.getStructure_type_fk();
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDrawing_type_fk())) {
					pValues[i++] = obj.getDrawing_type_fk();
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getSearchStr())) {		
					pValues[i++] = "%"+obj.getSearchStr()+"%";
					pValues[i++] = "%"+obj.getSearchStr()+"%";
					pValues[i++] = "%"+obj.getSearchStr()+"%";
					pValues[i++] = "%"+obj.getSearchStr()+"%";
					pValues[i++] = "%"+obj.getSearchStr()+"%";
					pValues[i++] = "%"+obj.getSearchStr()+"%";
					pValues[i++] = "%"+obj.getSearchStr()+"%";
					pValues[i++] = "%"+obj.getSearchStr()+"%";	
					pValues[i++] = "%"+obj.getSearchStr()+"%";
					pValues[i++] = "%"+obj.getSearchStr()+"%";
				}
				objsList = jdbcTemplate.query( qry,pValues, new BeanPropertyRowMapper<Design>(Design.class));
				
			}catch(Exception e){ 
				throw new Exception(e);
			}
			return objsList;
		}
	
		
		@Override
		public List<Design> getDesignsList(Design obj, int startIndex, int offset, String searchParameter)
				throws Exception {
			List<Design> objsList = null;
			try {
				String qry ="select design_id,d.project_id_fk,p.project_name,d.structure_id_fk,c.contract_name,c.contract_short_name,d.contract_id_fk,d.department_id_fk,d.consultant_contract_id_fk,d.proof_consultant_contract_id_fk,d.hod,d.dy_hod," +
				        "d.prepared_by_id_fk,d.structure_type_fk,d.drawing_type_fk,d.contractor_drawing_no,d.mrvc_drawing_no,d.division_drawing_no" +
				        ",d.hq_drawing_no,d.drawing_title"
				        +",TO_CHAR(d.gfc_released,'DD-MM-YYYY') AS gfc_released,d.remarks,d.modified_by,TO_CHAR(d.modified_date,'DD-MM-YYYY') as modified_date,d.design_seq_id,\"3pvc\" as threepvc, "
				        + "(SELECT s.structure_name FROM structure s WHERE s.structure_id::text = d.structure_id_fk::text LIMIT 1) AS structure_name "
				        + "from design d "
				        +"LEFT OUTER JOIN contract c ON d.contract_id_fk = c.contract_id "
				        +"LEFT OUTER JOIN project p  ON d.project_id_fk  =  p.project_id "
				        + " where design_id is not null";
					
				int arrSize = 0;
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
					qry = qry + " and d.project_id_fk = ?";
					arrSize++;
				}	
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {
					qry = qry + " and contract_id_fk = ANY(string_to_array(?, ','))";
					arrSize++;
				}	
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_id_fk())) {
					qry = qry + " and department_id_fk = ?";
					arrSize++;
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getHod())) {
					qry = qry + " and hod = ?";
					arrSize++;
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStructure_type_fk())) {
					qry = qry + " and structure_type_fk = ANY(string_to_array(?, ','))";
					arrSize++;
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDrawing_type_fk())) {
					qry = qry + " and drawing_type_fk = ANY(string_to_array(?, ','))";
					arrSize++;
				}
				
				if(!StringUtils.isEmpty(searchParameter)) {
					qry = qry + " and (contract_id_fk like ? or c.contract_short_name like ? or d.drawing_title like ? or d.structure_type_fk like ?"
							+ " or drawing_type_fk like ? or d.contractor_drawing_no like ? or d.mrvc_drawing_no like ? or d.division_drawing_no like ? or d.hq_drawing_no like ? or d.design_seq_id like ?)";
					arrSize++;
					arrSize++;
					arrSize++;
					arrSize++;
					arrSize++;
					arrSize++;
					arrSize++;
					arrSize++;
					arrSize++;
					arrSize++;
				}	
				
				if(!StringUtils.isEmpty(startIndex) && !StringUtils.isEmpty(offset)) {
					qry = qry + " ORDER BY design_id ASC offset ? rows  fetch next ? rows only";
					arrSize++;
					arrSize++;
				}	
				
				Object[] pValues = new Object[arrSize];
				int i = 0;
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
					pValues[i++] = obj.getProject_id_fk();
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {
					pValues[i++] = obj.getContract_id_fk();
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_id_fk())) {
					pValues[i++] = obj.getDepartment_id_fk();
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getHod())) {
					pValues[i++] = obj.getHod();
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStructure_type_fk())) {
					pValues[i++] = obj.getStructure_type_fk();
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDrawing_type_fk())) {
					pValues[i++] = obj.getDrawing_type_fk();
				}
				
				if(!StringUtils.isEmpty(searchParameter)) {
					pValues[i++] = "%"+searchParameter+"%";
					pValues[i++] = "%"+searchParameter+"%";
					pValues[i++] = "%"+searchParameter+"%";
					pValues[i++] = "%"+searchParameter+"%";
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
				
				objsList = jdbcTemplate.query( qry,pValues, new BeanPropertyRowMapper<Design>(Design.class));
				
			}catch(Exception e){ 
				throw new Exception(e);
			}
			return objsList;
		}
		
		@Override
		public List<Design> getDrawingApprovalMatrix(String drawingType) throws Exception {
			//System.out.println("drawingType = " + drawingType);
		    String sql =
		    		"SELECT " +
		    			    "approval_authority AS approvalAuthority, " +
		    			    "approval_order AS approvalOrder " +
		    			    "FROM drawing_approval_matrix " +
		    			    "WHERE drawing_type = ? " +
		    			    "ORDER BY approval_order";
	
		        List<Design> list = jdbcTemplate.query(
		                sql,
		                new Object[]{drawingType},
		                new BeanPropertyRowMapper<>(Design.class));
	
	//	        for (Design d : list) {
	//	        	System.out.println("Authority = " + d.getApprovalAuthority());
	//	        	System.out.println("Order = " + d.getApprovalOrder());
	//	        }
	
		        return list;
		}
		
		
	
		@Override
		public int getTotalRecords(Design obj, String searchParameter) throws Exception {
			int totalRecords = 0;
			try {
				String qry ="select count(*) as total_records from design d "  
						+"LEFT OUTER JOIN contract c ON d.contract_id_fk = c.contract_id "
						+"left join contractor c1 on c1.contractor_id=c.contractor_id_fk "
						+"LEFT OUTER JOIN project p  ON d.project_id_fk  =  p.project_id "
						+ " where design_id is not null";
					
				int arrSize = 0;
				if("Contractor".compareTo(obj.getUser_role_code())==0 && !StringUtils.isEmpty(obj.getUser_role_code())) {
					qry = qry + " and contractor_name=? "; 
					arrSize++;
				}
				
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
					qry = qry + " and d.project_id_fk = ?";
					arrSize++;
				}	
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {
					qry = qry + " and contract_id_fk = ANY(string_to_array(?, ','))"; 
					arrSize++;
				}	
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_id_fk())) {
					qry = qry + " and department_id_fk = ?";
					arrSize++;
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getHod())) {
					qry = qry + " and hod = ?";
					arrSize++;
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStructure_type_fk())) {
					qry = qry + " and structure_type_fk = ANY(string_to_array(?, ','))"; 
					arrSize++;
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDrawing_type_fk())) {
					qry = qry + " and drawing_type_fk = ANY(string_to_array(?, ','))"; 
					arrSize++;
				}
				
				if(!StringUtils.isEmpty(searchParameter)) {
					qry = qry + " and (contract_id_fk like ? or c.contract_short_name like ? or d.drawing_title like ? or d.structure_type_fk like ?"
							+ " or drawing_type_fk like ? or d.contractor_drawing_no like ? or d.mrvc_drawing_no like ? or d.division_drawing_no like ? or d.hq_drawing_no like ? or d.design_seq_id like ?)";
					arrSize++;
					arrSize++;
					arrSize++;
					arrSize++;
					arrSize++;
					arrSize++;
					arrSize++;
					arrSize++;
					arrSize++;
					arrSize++;
				}	
				
				//qry = qry + " offset 0 rows  fetch next 1 rows only0";
				Object[] pValues = new Object[arrSize];
				int i = 0;
				
				if("Contractor".compareTo(obj.getUser_role_code())==0 && !StringUtils.isEmpty(obj.getUser_role_code())) {
					pValues[i++] = obj.getUser_name();
				}			
				
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
					pValues[i++] = obj.getProject_id_fk();
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {
					pValues[i++] = obj.getContract_id_fk();
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_id_fk())) {
					pValues[i++] = obj.getDepartment_id_fk();
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getHod())) {
					pValues[i++] = obj.getHod();
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStructure_type_fk())) {
					pValues[i++] = obj.getStructure_type_fk();
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDrawing_type_fk())) {
					pValues[i++] = obj.getDrawing_type_fk();
				}
				
				if(!StringUtils.isEmpty(searchParameter)) {
					pValues[i++] = "%"+searchParameter+"%";
					pValues[i++] = "%"+searchParameter+"%";
					pValues[i++] = "%"+searchParameter+"%";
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
		public List<Design> structureList()throws Exception{
			List<Design> objsList = null;
			try {
				String qry ="select structure_type as structure_type_fk from structure_type";
					objsList = jdbcTemplate.query( qry, new BeanPropertyRowMapper<Design>(Design.class));	
			}catch(Exception e){ 
			throw new Exception(e);
			}
			return objsList;
		}
		@Override
		public List<Design> drawingTypeList()throws Exception{
			List<Design> objsList = null;
			try {
				String qry ="select drawing_type as drawing_type_fk from drawing_type";
					objsList = jdbcTemplate.query( qry, new BeanPropertyRowMapper<Design>(Design.class));	
			}catch(Exception e){ 
			throw new Exception(e);
			}
			return objsList;
		}
		
	
		
		/*@Override
		public List<Design> getOrganizationsByDrawingType(String drawingType, String stage) throws Exception {
	
		    String sql =
		        "SELECT approval_authority AS approvalAuthority, " +
		        "approval_order AS approvalOrder " +
		        "FROM drawing_approval_matrix " +
		        "WHERE drawing_type = ? " +
		        "ORDER BY approval_order";
	
		    List<Design> list = jdbcTemplate.query(
		            sql,
		            new Object[]{drawingType},
		            new BeanPropertyRowMapper<>(Design.class));
	
		    return list;
		}*/
		
		@Override
		public List<Design> getOrganizationsByDrawingType(String drawingType, String stage, String designId) throws Exception {
		    String sql = "SELECT approval_authority AS approvalAuthority, approval_order AS approvalOrder " +
		                 "FROM drawing_approval_matrix " +
		                 "WHERE drawing_type = ? " +
		                 "ORDER BY approval_order";
		    return jdbcTemplate.query(sql, new Object[]{drawingType}, new BeanPropertyRowMapper<>(Design.class));
		}
		

		@Override
		public List<Design> getDepartmentsByOrganization(String organization, String contract) throws Exception {

		    String sql;
		    Object[] params;

		    if ("Contractor".equalsIgnoreCase(organization)) {

		        sql = "SELECT DISTINCT d.department, d.department_name " +
		              "FROM contract c " +
		              "INNER JOIN \"user\" u ON u.organization = c.contractor_id_fk " +
		              "INNER JOIN department d ON d.department = u.department_fk " +
		              "WHERE c.contract_id = ? " +
		              "ORDER BY d.department_name";

		        params = new Object[]{contract};

		    } 
		    else {
		        sql = "SELECT DISTINCT d.department, d.department_name " +
		              "FROM contractor k " +
		              "INNER JOIN \"user\" u ON u.organization = k.contractor_id " +
		              "INNER JOIN department d ON d.department = u.department_fk " +
		              "WHERE (LOWER(TRIM(k.contractor_specilization_fk)) = LOWER(TRIM(?)) " +
		              "   OR LOWER(TRIM(k.contractor_name)) = LOWER(TRIM(?))) " +
		              "ORDER BY d.department_name";

		        params = new Object[]{organization, organization};
		    }

		    return jdbcTemplate.query(
		            sql,
		            params,
		            new BeanPropertyRowMapper<>(Design.class)
		    );
		}

		

		@Override
		public List<Design> getOfficialsByDepartment(String department, String organization, String contractId) throws Exception {

		    String qry;
		    Object[] params;

		    if ("Contractor".equalsIgnoreCase(organization)) {

		        qry = "SELECT DISTINCT u.user_id, u.user_name " +
		              "FROM contract c " +
		              "INNER JOIN \"user\" u ON u.organization = c.contractor_id_fk " +
		              "INNER JOIN department d ON d.department = u.department_fk " +
		              "WHERE c.contract_id = ? AND d.department = ? " +
		              "ORDER BY u.user_name";

		        params = new Object[]{contractId, department};

		    } 
		    else {
		        qry = "SELECT DISTINCT u.user_id, u.user_name " +
		              "FROM contractor k " +
		              "INNER JOIN \"user\" u ON u.organization = k.contractor_id " +
		              "INNER JOIN department d ON d.department = u.department_fk " +
		              "WHERE (LOWER(TRIM(k.contractor_specilization_fk)) = LOWER(TRIM(?)) " +
		              "   OR LOWER(TRIM(k.contractor_name)) = LOWER(TRIM(?))) " +
		              "AND d.department = ? " +
		              "ORDER BY u.user_name";

		        params = new Object[]{organization, organization, department};
		    }
		    return jdbcTemplate.query(
		            qry,
		            params,
		            new BeanPropertyRowMapper<>(Design.class)
		    );
		}

		
		@Override
		public List<Design> getDepartmentList() throws Exception {
		    List<Design> departmentList = null;
		    try {
	
		        String sql = "SELECT department, department_name "
		                   + "FROM department "
		                   + "ORDER BY department_name";
	
		        departmentList = jdbcTemplate.query(
		                sql,
		                new BeanPropertyRowMapper<>(Design.class));
	
		    } catch (Exception e) {
		        throw new Exception(e);
		    }
	
		    return departmentList;
		}
		
		@Override
		public List<Design> getContractList()throws Exception{
			List<Design> objList = null;
			try {
				String qry ="select contract_id as contract_id_fk,contract_name from contract";
					objList = jdbcTemplate.query( qry, new BeanPropertyRowMapper<Design>(Design.class));	
			}catch(Exception e){ 
			throw new Exception(e);
			}
			return objList;
		}
		
		@Override
		public List<Design> getPreparedByList()throws Exception{
			List<Design> objList = null;
			try {
				String qry ="select prepared_by as prepared_by_id_fk from design_prepared_by";
					objList = jdbcTemplate.query( qry, new BeanPropertyRowMapper<Design>(Design.class));	
			}catch(Exception e){ 
			throw new Exception(e);
			}
			return objList;
		}
		
		@Override
		public List<Design> getRevisionStatuses()throws Exception{
			List<Design> objList = null;
			try {
				String qry ="select revision_status from revision_status";
					objList = jdbcTemplate.query( qry, new BeanPropertyRowMapper<Design>(Design.class));	
			}catch(Exception e){ 
			throw new Exception(e);
			}
			return objList;
		}
		
		@Override
		public List<Design> getAsBuiltStatuses()throws Exception{
			List<Design> objList = null;
			try {
				String qry ="select as_built_status from as_built_status";
					objList = jdbcTemplate.query( qry, new BeanPropertyRowMapper<Design>(Design.class));	
			}catch(Exception e){ 
			throw new Exception(e);
			}
			return objList;
		}
	
	
		@Override
		public Design getDesignDetails(Design obj) throws Exception {
		    Design dObj = null;
		    try {
		        Integer designId = Integer.parseInt(obj.getDesign_id());

		        String qry = "select design_id,approving_railway,approval_authority_fk,structure_id_fk," +
		                "TO_CHAR(d.required_date,'DD-MM-YYYY') AS required_date,d.project_id_fk,p.project_name," +
		                "c.contract_short_name,d.contract_id_fk,d.department_id_fk,d.consultant_contract_id_fk," +
		                "d.proof_consultant_contract_id_fk,d.hod,d.dy_hod," +
		                "d.prepared_by_id_fk,d.structure_type_fk,d.drawing_type_fk,d.contractor_drawing_no," +
		                "d.mrvc_drawing_no,d.division_drawing_no,d.hq_drawing_no,d.drawing_title," +
		                "TO_CHAR(d.gfc_released,'DD-MM-YYYY') AS gfc_released," +
		                "d.remarks,d.component,d.design_seq_id,\"3pvc\" as threepvc, " +
		                "(SELECT s.structure_name FROM structure s WHERE s.structure_id::text = d.structure_id_fk::text LIMIT 1) AS structure_name " +
		                "from design d " +
		                "LEFT OUTER JOIN contract c ON d.contract_id_fk = c.contract_id " +
		                "LEFT OUTER JOIN project p ON d.project_id_fk = p.project_id " +
		                "where design_id is not null and design_id = ?";

		        dObj = jdbcTemplate.queryForObject(qry, new Object[]{designId}, new BeanPropertyRowMapper<>(Design.class));

		        if (dObj != null) {
		            String qry2 = "select distinct revision,\"current\",TO_CHAR(revision_date,'DD-MM-YYYY') AS revision_date," +
		                    "remarks,revision_status_fk,drawing_no,correspondence_letter_no,upload_file,design_status_id " +
		                    "from design_revisions where design_id_fk = ?";
		            List<Design> objList = jdbcTemplate.query(qry2, new Object[]{designId}, new BeanPropertyRowMapper<>(Design.class));
		            dObj.setDesignRevisions(objList);
		        }

		        if (dObj != null) {
		            String qry2b = "select id, design_file_type_fk, name, design_id_fk, attachment " +
		                    "from design_files where design_id_fk = ?";
		            List<Design> objList = jdbcTemplate.query(qry2b, new Object[]{designId}, new BeanPropertyRowMapper<>(Design.class));
		            dObj.setDesignFilesList(objList);
		        }

		        if (dObj != null) {
		        	String qry3 =
		        	        "SELECT " +
		        	        "id, " +
		        	        "design_id_fk, " +
		        	        "drawing_no, " +
		        	        "stage_fk, " +
		        	        "submitted_by_authority, " +
		        	        "submitted_by_department, " +
		        	        "submitted_by_official, " +
		        	        "submitted_to_authority, " +
		        	        "submitted_to_department, " +
		        	        "submitted_to_official, " +
		        	        "TO_CHAR(submitted_date,'DD-MM-YYYY') AS submitted_date, " +
		        	        "submssion_purpose AS submission_purpose, " +
		        	        "correspondence, " +
		        	        "remarks, " +
		        	        "latest AS \"latest_disp\", " +
		        	        "upload_file " +
		        	        "FROM design_status " +
		        	        "WHERE design_id_fk=? " +
		        	        "ORDER BY id ASC";

		            List<Design> statusList = jdbcTemplate.query(qry3, new Object[]{designId}, new BeanPropertyRowMapper<>(Design.class));
		            dObj.setDesignStatusList(statusList);

		            if (statusList != null) {
		                for (Design statusObj : statusList) {
		                    // design_status_id in design_revisions is also an integer FK — cast statusObj.getId() the same way
		                    Integer statusId = statusObj.getId() != null ? Integer.parseInt(statusObj.getId()) : null;

		                    String revQry = "select revision, \"current\", " +
		                            "TO_CHAR(revision_date,'DD-MM-YYYY') AS revision_date, " +
		                            "remarks, revision_status_fk, drawing_no, " +
		                            "correspondence_letter_no, upload_file, design_status_id " +
		                            "from design_revisions " +
		                            "where design_id_fk = ? AND design_status_id = ?";

		                    List<Design> revList = jdbcTemplate.query(revQry,
		                            new Object[]{designId, statusId},
		                            new BeanPropertyRowMapper<>(Design.class));
		                    statusObj.setDesignRevisions(revList);
		                }
		            }
		        }

		    } catch (Exception e) {
		        throw new Exception(e);
		    }
		    return dObj;
		}
	
		
		// Shared helper — add this as a private method in DesignRepository
		private void ensureDirectoryExists(String path) {
		    java.io.File dir = new java.io.File(path);
		    if (!dir.exists()) {
		        boolean created = dir.mkdirs();
		        System.out.println("📁 Created upload directory [" + path + "]: " + created);
		    }
		}
		
		
		@Override
		public String addDesign(Design obj) throws Exception {
		    TransactionDefinition def = new DefaultTransactionDefinition();
		    TransactionStatus status = transactionManager.getTransaction(def);
	
		    String designSeqId = null;
		    String designId = null;
	
		    try {
		        NamedParameterJdbcTemplate namedParamJdbcTemplate = new NamedParameterJdbcTemplate(dataSource);
	
		        // ✅ Generate and set sequence ID
		        designSeqId = getAutoGeneratedDesignId(obj);
		        obj.setDesign_seq_id(designSeqId);
		        
		     // ✅ Normalize FK-style fields: convert "" to null so they don't
		     // violate foreign key constraints on the design table.
		     obj.setPrepared_by_id_fk(nullIfEmpty(obj.getPrepared_by_id_fk()));
		     obj.setConsultant_contract_id_fk(nullIfEmpty(obj.getConsultant_contract_id_fk()));
		     obj.setProof_consultant_contract_id_fk(nullIfEmpty(obj.getProof_consultant_contract_id_fk()));
		     obj.setStructure_type_fk(nullIfEmpty(obj.getStructure_type_fk()));
		     obj.setDrawing_type_fk(nullIfEmpty(obj.getDrawing_type_fk()));
		     obj.setApproval_authority_fk(nullIfEmpty(obj.getApproval_authority_fk()));
		     obj.setStructure_id_fk(nullIfEmpty(obj.getStructure_id_fk()));
		     obj.setHod(nullIfEmpty(obj.getHod()));
		     obj.setDy_hod(nullIfEmpty(obj.getDy_hod()));
	
		        // ✅ Insert into design table
		        String qry = "INSERT INTO design (project_id_fk, contract_id_fk, department_id_fk, hod, dy_hod, prepared_by_id_fk, "
		                + "consultant_contract_id_fk, proof_consultant_contract_id_fk, structure_type_fk, drawing_type_fk, "
		                + "contractor_drawing_no, mrvc_drawing_no, division_drawing_no, hq_drawing_no, drawing_title, "
		                + "gfc_released, remarks, approving_railway, approval_authority_fk, structure_id_fk, required_date, "
		                + "component, design_seq_id, \"3pvc\") "
		                + "VALUES (:project_id_fk, :contract_id_fk, :department_id_fk, :hod, :dy_hod, :prepared_by_id_fk, "
		                + ":consultant_contract_id_fk, :proof_consultant_contract_id_fk, :structure_type_fk, :drawing_type_fk, "
		                + ":contractor_drawing_no, :mrvc_drawing_no, :division_drawing_no, :hq_drawing_no, :drawing_title, "
		                + "CAST(NULLIF(:gfc_released,'') AS date), :remarks, :approving_railway, :approval_authority_fk, :structure_id_fk, "
		                + "CAST(NULLIF(:required_date,'') AS date), "
		                + ":component, :design_seq_id, :threepvc)";
		        
		        SqlParameterSource paramSource = new BeanPropertySqlParameterSource(obj);
		        KeyHolder keyHolder = new GeneratedKeyHolder();
		        int count = namedParamJdbcTemplate.update(qry, paramSource, keyHolder, new String[]{"design_id"});

		        if (count > 0 && keyHolder.getKey() != null) {
		            designId = String.valueOf(keyHolder.getKey().intValue());
		            obj.setDesign_id(designId);

		            // ✅ Save Drawing Status uploaded files
		            MultipartFile[] statusFiles = obj.getStatusFiles();
		            if (statusFiles != null) {
		            	ensureDirectoryExists(designFolderPath + "/DESIGN_STATUS_FILES/");  
		                String[] uploadFiles = new String[statusFiles.length];
		                for (int i = 0; i < statusFiles.length; i++) {
		                    MultipartFile file = statusFiles[i];
		                    System.out.println("🔍 statusFiles[" + i + "] name=" + (file != null ? file.getOriginalFilename() : "null")
		                            + " size=" + (file != null ? file.getSize() : -1)
		                            + " isEmpty=" + (file != null ? file.isEmpty() : true));
		                    if (file != null && !file.isEmpty()) {
		                        String originalName = file.getOriginalFilename();
		                        String today = new SimpleDateFormat("yyyy-MM-dd").format(new Date());
		                        String newFileName = designId + "_" + originalName;
		                        try {
		                        	FileUploads.singleFileSaving(file, designFolderPath + "/DESIGN_STATUS_FILES/", newFileName);
		                            uploadFiles[i] = newFileName;		                           
		                        } catch (Exception fileEx) {		                           
		                            fileEx.printStackTrace();
		                            uploadFiles[i] = null;
		                        }
		                    } else {
		                        uploadFiles[i] = null;
		                    }
		                }
		                obj.setUpload_files(uploadFiles);
		            }
		            insertDesignStatus(obj, designId);

		            // ✅ Insert messages for executives, HOD, and Dy HOD
		            String messageQry = "INSERT INTO messages (message, user_id_fk, redirect_url, created_date, message_type) "
		                              + "VALUES (:message, :user_id_fk, :redirect_url, CURRENT_TIMESTAMP, :message_type)";

		            String executives = getDDExecutives(obj.getProject_id_fk());
		            if (!StringUtils.isEmpty(executives)) {
		                String[] splitStr = executives.split(",");
		                for (String execId : splitStr) {
		                    Messages msgObj = new Messages();
		                    msgObj.setUser_id_fk(execId);
		                    msgObj.setMessage("A new Design & Drawing against " + obj.getProject_id_fk() + " has been added");
		                    msgObj.setRedirect_url("/get-design/" + designId);
		                    msgObj.setMessage_type("Design & Drawing");
		                    namedParamJdbcTemplate.update(messageQry, new BeanPropertySqlParameterSource(msgObj));
		                }

		                if (!StringUtils.isEmpty(obj.getHod())) {
		                    Messages msgObj = new Messages();
		                    msgObj.setUser_id_fk(obj.getHod());
		                    msgObj.setMessage("A new Design & Drawing against " + obj.getProject_id_fk() + " has been added");
		                    msgObj.setRedirect_url("/get-design/" + designId);
		                    msgObj.setMessage_type("Design & Drawing");
		                    namedParamJdbcTemplate.update(messageQry, new BeanPropertySqlParameterSource(msgObj));
		                }

		                if (!StringUtils.isEmpty(obj.getDy_hod())) {
		                    Messages msgObj1 = new Messages();
		                    msgObj1.setUser_id_fk(obj.getDy_hod());
		                    msgObj1.setMessage("A new Design & Drawing against " + obj.getProject_id_fk() + " has been added");
		                    msgObj1.setRedirect_url("/get-design/" + designId);
		                    msgObj1.setMessage_type("Design & Drawing");
		                    namedParamJdbcTemplate.update(messageQry, new BeanPropertySqlParameterSource(msgObj1));
		                }
		            }
		        }   
		        transactionManager.commit(status);
		    } catch (Exception e) {
		        transactionManager.rollback(status);
		        e.printStackTrace();
		        throw new Exception("Error while adding design", e);
		    }
	
		    return designSeqId;
		}
		private String nullIfEmpty(String val) {
		    return (val != null && !val.trim().isEmpty()) ? val : null;
		}
	
		private void insertDesignStatus(Design obj, String designId) throws Exception {

		    String sql =
		            "INSERT INTO design_status(" +
		            "design_id_fk," +
		            "drawing_no," +
		            "stage_fk," +
		            "submitted_by_authority," +
		            "submitted_by_department," +
		            "submitted_by_official," +
		            "submitted_to_authority," +
		            "submitted_to_department," +
		            "submitted_to_official," +
		            "submssion_purpose," +
		            "correspondence," +
		            "remarks," +
		            "submitted_date," +
		            "latest," +
		            "upload_file" +
		            ") VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)";

		    if (obj.getSub_drawing_nos() == null) {
		        return;
		    }

		    for (int i = 0; i < obj.getSub_drawing_nos().length; i++) {

		        String uploadFile = (obj.getUpload_files() != null && obj.getUpload_files().length > i) ? obj.getUpload_files()[i] : null;
		        String correspondence = (obj.getCorrespondences() != null && obj.getCorrespondences().length > i) ? obj.getCorrespondences()[i] : null;

		        java.sql.Date submittedDate = null;
		        if (obj.getSubmitted_dates() != null && obj.getSubmitted_dates().length > i) {
		            String rawDate = obj.getSubmitted_dates()[i];
		            if (rawDate != null && !rawDate.isEmpty()) {
		                submittedDate = java.sql.Date.valueOf(rawDate);
		            }
		        }

		        String stageFk = (obj.getStage_fks() != null && obj.getStage_fks().length > i) ? obj.getStage_fks()[i] : null;
		        String subByAuth = (obj.getSubmitted_by_authority() != null && obj.getSubmitted_by_authority().length > i) ? obj.getSubmitted_by_authority()[i] : null;
		        String subByDept = (obj.getSubmitted_by_department() != null && obj.getSubmitted_by_department().length > i) ? obj.getSubmitted_by_department()[i] : null;
		        String subByOff = (obj.getSubmitted_by_official() != null && obj.getSubmitted_by_official().length > i) ? obj.getSubmitted_by_official()[i] : null;
		        String subToAuth = (obj.getSubmitted_to_authority() != null && obj.getSubmitted_to_authority().length > i) ? obj.getSubmitted_to_authority()[i] : null;
		        String subToDept = (obj.getSubmitted_to_department() != null && obj.getSubmitted_to_department().length > i) ? obj.getSubmitted_to_department()[i] : null;
		        String subToOff = (obj.getSubmitted_to_official() != null && obj.getSubmitted_to_official().length > i) ? obj.getSubmitted_to_official()[i] : null;
		        String purpose = (obj.getSubmssion_purposes() != null && obj.getSubmssion_purposes().length > i) ? obj.getSubmssion_purposes()[i] : null;
		        String remarksVal = (obj.getStatus_remarks_arr() != null && obj.getStatus_remarks_arr().length > i) ? obj.getStatus_remarks_arr()[i] : null;
		        String latestVal = (obj.getLatest() != null && obj.getLatest().length > i) ? obj.getLatest()[i] : "No";

		        jdbcTemplate.update(sql,
		            Integer.parseInt(designId),
		            obj.getSub_drawing_nos()[i] == null ? null : obj.getSub_drawing_nos()[i].trim(),
		            stageFk,
		            subByAuth,
		            subByDept,
		            subByOff,
		            subToAuth,
		            subToDept,
		            subToOff,
		            purpose,
		            correspondence,
		            remarksVal,
		            submittedDate,
		            latestVal,
		            uploadFile
		        );
		    }
		}
	//	private boolean hasRevisionData(Design obj) {
	//
	//	    if (obj.getRevisions() != null) {
	//	        for (String s : obj.getRevisions()) {
	//	            if (s != null && !s.trim().isEmpty()) return true;
	//	        }
	//	    }
	//
	//	    if (obj.getDrawing_nos() != null) {
	//	        for (String s : obj.getDrawing_nos()) {
	//	            if (s != null && !s.trim().isEmpty()) return true;
	//	        }
	//	    }
	//
	//	    if (obj.getCorrespondence_letter_nos() != null) {
	//	        for (String s : obj.getCorrespondence_letter_nos()) {
	//	            if (s != null && !s.trim().isEmpty()) return true;
	//	        }
	//	    }
	//
	//	    if (obj.getRevision_dates() != null) {
	//	        for (String s : obj.getRevision_dates()) {
	//	            if (s != null && !s.trim().isEmpty()) return true;
	//	        }
	//	    }
	//
	//	    if (obj.getRevision_status_fks() != null) {
	//	        for (String s : obj.getRevision_status_fks()) {
	//	            if (s != null && !s.trim().isEmpty()) return true;
	//	        }
	//	    }
	//
	//	    if (obj.getRemarkss() != null) {
	//	        for (String s : obj.getRemarkss()) {
	//	            if (s != null && !s.trim().isEmpty()) return true;
	//	        }
	//	    }
	//
	//	    return false;
	//	}
	
		
		private String getDDExecutives(String project_id) throws Exception {
			String executives="";
			try {
				String qry = "SELECT STRING_AGG(u.user_id, ',') user_id " +
			             "FROM designexecutives re " +
			             "LEFT JOIN \"user\" u on re.executive_user_id_fk = u.user_id " +
			             "left join project w on re.project_id_fk = w.project_id " +
			             "where project_id=?";
				executives = (String) jdbcTemplate.queryForObject(qry, new Object[] { project_id }, String.class);
			} catch (Exception e) {
				throw new Exception(e);
			}		
			return executives;
		}	
		
		
		private String getAutoGeneratedDesignId(Design obj) {
		    String projectId = obj.getProject_id_fk();
		    String drawingType = obj.getDrawing_type_fk();
		    try {
		        Integer projectCount = jdbcTemplate.queryForObject(
		            "SELECT COUNT(*) FROM project WHERE project_id = ?", Integer.class, projectId);
		        if (projectCount == null || projectCount == 0) {
		            throw new IllegalStateException("Project '" + projectId + "' not found in project table");
		        }

		        List<String> codes = jdbcTemplate.queryForList(
		            "SELECT drawing_type_code FROM drawing_type WHERE drawing_type = ?", String.class, drawingType);
		        if (codes.isEmpty()) {
		            throw new IllegalStateException("Drawing Type '" + drawingType + "' not found in drawing_type table");
		        }
		        String code = codes.get(0);
		        if (code == null || code.trim().isEmpty()) {
		            throw new IllegalStateException("Drawing Type '" + drawingType + "' has no drawing_type_code");
		        }

		        String prefix = projectId + "-" + obj.getStructure_type_fk() + "-" + obj.getStructure_id_fk()
		                + "-" + obj.getComponent() + "-" + code + "-";

		        // serialise two saves on the same prefix so they can't both read the same max
		        jdbcTemplate.queryForObject("SELECT pg_advisory_xact_lock(hashtext(?))::text", String.class, prefix);

		        Integer next = jdbcTemplate.queryForObject(
		            "SELECT COALESCE(MAX(CAST(SUBSTRING(design_seq_id FROM '[0-9]+$') AS integer)), 0) + 1 " +
		            "FROM design WHERE position(CAST(? AS text) in design_seq_id) = 1",
		            Integer.class, prefix);

		        return prefix + String.format("%04d", next);
		    } catch (Exception e) {
		        e.printStackTrace();
		        throw new RuntimeException("Failed to generate design ID: " + e.getMessage(), e);
		    }
		}
	
		@Override
		public String updateDesign(Design obj) throws Exception {
			
			boolean flag = false;
			TransactionDefinition def = new DefaultTransactionDefinition();
			TransactionStatus status = transactionManager.getTransaction(def);
			try{
				
				if (StringUtils.isEmpty(obj.getDesign_seq_id()))
				{
					String design_seq_id = getAutoGeneratedDesignId(obj);
					obj.setDesign_seq_id(design_seq_id);
				}
				
				NamedParameterJdbcTemplate namedParamJdbcTemplate = new NamedParameterJdbcTemplate(dataSource);	
				String qry = "UPDATE design SET contract_id_fk= :contract_id_fk,department_id_fk=:department_id_fk,hod=:hod,dy_hod=:dy_hod,prepared_by_id_fk=:prepared_by_id_fk,consultant_contract_id_fk=:consultant_contract_id_fk,proof_consultant_contract_id_fk=:proof_consultant_contract_id_fk,structure_type_fk=:structure_type_fk"
					    + ",drawing_type_fk=:drawing_type_fk,contractor_drawing_no=:contractor_drawing_no,mrvc_drawing_no=:mrvc_drawing_no,division_drawing_no=:division_drawing_no,hq_drawing_no=:hq_drawing_no,drawing_title=:drawing_title,"
					    + "gfc_released=CAST(NULLIF(:gfc_released,'') AS date),remarks=:remarks,design_seq_id=:design_seq_id,"
					    + "approving_railway=:approving_railway,approval_authority_fk=:approval_authority_fk,required_date=CAST(NULLIF(:required_date,'') AS date),structure_id_fk=:structure_id_fk,modified_by=:created_by_user_id_fk,modified_date=CURRENT_TIMESTAMP,component=:component,\"3pvc\"=:threepvc   "
					    + "WHERE design_id = CAST(:design_id AS integer)";
				BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(obj);	
				int count = namedParamJdbcTemplate.update(qry, paramSource);	
			
				if(count > 0) {
					flag = true;
					
					String deleteFilesQry = "delete from design_files where design_id_fk = CAST(:design_id AS integer)";		 
					Design fileObj = new Design();
					fileObj.setDesign_id(obj.getDesign_id());
					paramSource = new BeanPropertySqlParameterSource(obj);	
					namedParamJdbcTemplate.update(deleteFilesQry, paramSource);
				
					 flag = true;
					 int  docArrSize = 0;
					 if (!StringUtils.isEmpty(obj.getDesignDocumentFileNames()) && obj.getDesignDocumentFileNames().length > 0) {
							obj.setDesignDocumentFileNames(CommonMethods.replaceEmptyByNullInSringArray(obj.getDesignDocumentFileNames()));
							if (docArrSize < obj.getDesignDocumentFileNames().length) {
								docArrSize = obj.getDesignDocumentFileNames().length;
							}
						}
						if (!StringUtils.isEmpty(obj.getDesign_file_typess()) && obj.getDesign_file_typess().length > 0) {
							obj.setDesign_file_typess(CommonMethods.replaceEmptyByNullInSringArray(obj.getDesign_file_typess()));
							if (docArrSize < obj.getDesign_file_typess().length) {
								docArrSize = obj.getDesign_file_typess().length;
							}
						}
						if (!StringUtils.isEmpty(obj.getDesignDocumentNames()) && obj.getDesignDocumentNames().length > 0) {
							obj.setDesignDocumentNames(CommonMethods.replaceEmptyByNullInSringArray(obj.getDesignDocumentNames()));
							if (docArrSize < obj.getDesignDocumentNames().length) {
								docArrSize = obj.getDesignDocumentNames().length;
							} 
						}
						for (int i = 0; i < docArrSize; i++) {
						   if(!StringUtils.isEmpty(obj.getDesignDocumentFiles()) && obj.getDesignDocumentFiles().length > 0) {
								
							   String file_insert_qry = "INSERT into design_files ( design_id_fk,design_file_type_fk,name, attachment) VALUES (CAST(:design_id AS integer),:design_file_type_fk,:name,:attachment)";
								MultipartFile designFiles = obj.getDesignDocumentFiles()[i];
								if (((null != designFiles && !designFiles.isEmpty()) || !StringUtils.isEmpty(obj.getDesignDocumentFileNames())) 
										&& !StringUtils.isEmpty(obj.getDesign_file_typess().length > 0) && !StringUtils.isEmpty(obj.getDesign_file_typess()[i])
										&& !StringUtils.isEmpty(obj.getDesignDocumentNames()) && !StringUtils.isEmpty(obj.getDesignDocumentNames()[i]))  {
										String saveDirectory = CommonConstants2.DESIGN_FILE_SAVING_PATH ;
										String fileName = designFiles.getOriginalFilename();
										DateFormat df = new SimpleDateFormat("ddMMYY-HHmm"); 
										String fileName_new = null;
										if(!designFiles.isEmpty()) {
											 fileName_new = "Design-"+obj.getDesign_id() +"-"+ df.format(new Date()) +"."+ fileName.split("\\.")[1];
										}else {
											 fileName_new = obj.getDesignDocumentFileNames()[i];
										}
										FileUploads.singleFileSaving(designFiles, saveDirectory, fileName_new);
										int lwn = obj.getDesign_file_typess().length;
										String design_file_type_fk =  null;
										if(obj.getDesign_file_typess().length > 0) {
											design_file_type_fk = obj.getDesign_file_typess()[i];
										}
										String name = null;
										if(obj.getDesignDocumentNames().length > 0) {
											name = obj.getDesignDocumentNames()[i];
										}
										
										fileObj = new Design();
										fileObj.setDesign_id(obj.getDesign_id());
										fileObj.setDesign_file_type_fk(design_file_type_fk);
										fileObj.setName(name);
										fileObj.setAttachment(fileName_new);
										//fileObj.setStatus(CommonConstants.ACTIVE);
										
										paramSource = new BeanPropertySqlParameterSource(fileObj);	
										namedParamJdbcTemplate.update(file_insert_qry, paramSource);
								}
							}	
						}
				}
				if(flag) {
					/*
					 * String deleteQry =
					 * "DELETE from design_revisions where design_id_fk = :design_id"; paramSource =
					 * new BeanPropertySqlParameterSource(obj); count =
					 * namedParamJdbcTemplate.update(deleteQry, paramSource);
					 * 
					 * String qryDesignRevision =
					 * "INSERT INTO design_revisions (design_id_fk,revision,drawing_no,correspondence_letter_no,revision_date,"
					 * +
					 * "revision_status_fk,[current],remarks,upload_file,design_status_id) VALUES(?,?,?,?,?,?,?,?,?,?)"
					 * ;
					 * 
					 * int[] counts = jdbcTemplate.batchUpdate(qryDesignRevision, new
					 * BatchPreparedStatementSetter() {
					 * 
					 * @Override public void setValues(PreparedStatement ps, int i) throws
					 * SQLException { try { int k = 1; ps.setString(k++, obj.getDesign_id());
					 * ps.setString(k++, (obj.getRevisions() != null && obj.getRevisions().length >
					 * i) ? obj.getRevisions()[i] : null); ps.setString(k++, (obj.getDrawing_nos()
					 * != null && obj.getDrawing_nos().length > i) ? obj.getDrawing_nos()[i] :
					 * null); ps.setString(k++, (obj.getCorrespondence_letter_nos() != null &&
					 * obj.getCorrespondence_letter_nos().length > i) ?
					 * obj.getCorrespondence_letter_nos()[i] : null); ps.setString(k++,
					 * DateParser.parse((obj.getRevision_dates() != null &&
					 * obj.getRevision_dates().length > i) ? obj.getRevision_dates()[i] : null));
					 * ps.setString(k++, (obj.getRevision_status_fks() != null &&
					 * obj.getRevision_status_fks().length > i) ? obj.getRevision_status_fks()[i] :
					 * null); ps.setString(k++, (obj.getCurrents() != null &&
					 * obj.getCurrents().length > i) ? obj.getCurrents()[i] : null);
					 * ps.setString(k++, (obj.getRemarkss() != null && obj.getRemarkss().length > i)
					 * ? obj.getRemarkss()[i] : null);
					 * 
					 * System.out.println("==== REVISION DEBUG ===="); System.out.println("i = " +
					 * i);
					 * 
					 * System.out.println("revisions length = " + (obj.getRevisions() == null ?
					 * "NULL" : obj.getRevisions().length));
					 * 
					 * System.out.println("uploadFiles length = " + (obj.getUploadFiles() == null ?
					 * "NULL" : obj.getUploadFiles().length));
					 * 
					 * System.out.println("design_status_ids length = " +
					 * (obj.getDesign_status_ids() == null ? "NULL" :
					 * obj.getDesign_status_ids().length));
					 * 
					 * String docFileName = null; MultipartFile multipartFile = null;
					 * 
					 * if (obj.getUploadFiles() != null && obj.getUploadFiles().length > i) {
					 * 
					 * multipartFile = obj.getUploadFiles()[i]; }
					 * 
					 * // ✅ Check if file really uploaded if (multipartFile != null &&
					 * !multipartFile.isEmpty() && multipartFile.getSize() > 0) {
					 * 
					 * String saveDirectory = CommonConstants.DESIGN_REVISION_FILES; String
					 * originalFileName = multipartFile.getOriginalFilename();
					 * 
					 * DateFormat df = new SimpleDateFormat("ddMMyy-HHmm-ssSSS"); String fileNameNew
					 * = "Design-Revision-" + df.format(new Date()) + "." +
					 * originalFileName.substring(originalFileName.lastIndexOf(".") + 1);
					 * 
					 * docFileName = fileNameNew;
					 * 
					 * // Save file physically FileUploads.singleFileSaving(multipartFile,
					 * saveDirectory, fileNameNew);
					 * 
					 * // ✅ Save filename in DB ps.setString(k++, docFileName);
					 * 
					 * } else { // ✅ No file uploaded → store NULL in DB ps.setNull(k++,
					 * java.sql.Types.VARCHAR); } System.out.println("Revision Row : " + i);
					 * System.out.println("design_status_id value : " + (obj.getDesign_status_ids()
					 * != null && obj.getDesign_status_ids().length > i ?
					 * obj.getDesign_status_ids()[i] : "NULL")); ps.setString(k++,
					 * (obj.getDesign_status_ids() != null && obj.getDesign_status_ids().length > i
					 * && !StringUtils.isEmpty(obj.getDesign_status_ids()[i])) ?
					 * obj.getDesign_status_ids()[i] : null);
					 * 
					 * 
					 * } catch (Exception e) { e.printStackTrace();
					 * System.out.println("Revision Insert Error Row : " + i);
					 * 
					 * } }
					 * 
					 * @Override public int getBatchSize() { int arraySize = 0;
					 * if(!StringUtils.isEmpty(obj.getRevisions()) && obj.getRevisions().length > 0)
					 * { obj.setRevisions(CommonMethods.replaceEmptyByNullInSringArray(obj.
					 * getRevisions())); if(arraySize < obj.getRevisions().length) { arraySize =
					 * obj.getRevisions().length; } } if(!StringUtils.isEmpty(obj.getDrawing_nos())
					 * && obj.getDrawing_nos().length > 0) {
					 * obj.setDrawing_nos(CommonMethods.replaceEmptyByNullInSringArray(obj.
					 * getDrawing_nos())); if(arraySize < obj.getDrawing_nos().length) { arraySize =
					 * obj.getDrawing_nos().length; } }
					 * if(!StringUtils.isEmpty(obj.getCorrespondence_letter_nos()) &&
					 * obj.getCorrespondence_letter_nos().length > 0) {
					 * obj.setCorrespondence_letter_nos(CommonMethods.replaceEmptyByNullInSringArray
					 * (obj.getCorrespondence_letter_nos())); if(arraySize <
					 * obj.getCorrespondence_letter_nos().length) { arraySize =
					 * obj.getCorrespondence_letter_nos().length; } }
					 * 
					 * if(!StringUtils.isEmpty(obj.getRevision_dates()) &&
					 * obj.getRevision_dates().length > 0) {
					 * obj.setRevision_dates(CommonMethods.replaceEmptyByNullInSringArray(obj.
					 * getRevision_dates())); if(arraySize < obj.getRevision_dates().length) {
					 * arraySize = obj.getRevision_dates().length; } }
					 * if(!StringUtils.isEmpty(obj.getRevision_status_fks()) &&
					 * obj.getRevision_status_fks().length > 0) {
					 * obj.setRevision_status_fks(CommonMethods.replaceEmptyByNullInSringArray(obj.
					 * getRevision_status_fks())); if(arraySize <
					 * obj.getRevision_status_fks().length) { arraySize =
					 * obj.getRevision_status_fks().length; } }
					 * if(!StringUtils.isEmpty(obj.getRemarkss()) && obj.getRemarkss().length > 0) {
					 * obj.setRemarkss(CommonMethods.replaceEmptyByNullInSringArray(obj.getRemarkss(
					 * ))); if(arraySize < obj.getRemarkss().length) { arraySize =
					 * obj.getRemarkss().length; } } if(!StringUtils.isEmpty(obj.getUploadFiles())
					 * && obj.getUploadFiles().length > 0) { if(arraySize <
					 * obj.getUploadFiles().length) { arraySize = obj.getUploadFiles().length; } }
					 * if(obj.getDesign_status_ids() != null && obj.getDesign_status_ids().length >
					 * 0) { if(arraySize < obj.getDesign_status_ids().length) { arraySize =
					 * obj.getDesign_status_ids().length; } } return arraySize; } });
					 */
					
					// Step 1: Delete revisions first (FK dependency)
					//String deleteRevQry = "DELETE from design_revisions where design_id_fk = :design_id";
					//paramSource = new BeanPropertySqlParameterSource(obj);
					//count = namedParamJdbcTemplate.update(deleteRevQry, paramSource);
	
					// Step 2: Delete design_status
					String deleteQryForDesignStatus = "DELETE from design_status where design_id_fk = CAST(:design_id AS integer)";
					paramSource = new BeanPropertySqlParameterSource(obj);
					count = namedParamJdbcTemplate.update(deleteQryForDesignStatus, paramSource);
	
					// Step 3: Insert design_status one by one to capture generated IDs
					List<String> generatedStatusIds = new ArrayList<>();
					if(obj.getStage_fks() != null && obj.getStage_fks().length > 0) {
						
						MultipartFile[] statusFiles = obj.getStatusFiles();
						if (statusFiles != null) {
						    final String statusDir = designFolderPath + "/DESIGN_STATUS_FILES/";
						    ensureDirectoryExists(statusDir);
						    String[] uploadFiles = new String[statusFiles.length];
						    for (int i = 0; i < statusFiles.length; i++) {
						        MultipartFile file = statusFiles[i];
						        String oldFile = (obj.getUpload_files() != null && obj.getUpload_files().length > i) ? obj.getUpload_files()[i] : null;

						        System.out.println("🔍 [update] statusFiles[" + i + "] name=" + (file != null ? file.getOriginalFilename() : "null")
						                + " isEmpty=" + (file != null ? file.isEmpty() : true) + " oldFile=" + oldFile);

						        if (file != null && !file.isEmpty()) {
						            String originalName = file.getOriginalFilename();
						            String newFileName = obj.getDesign_id() + "_" + originalName;
						            try {
						                FileUploads.singleFileSaving(file, statusDir, newFileName);
						                uploadFiles[i] = newFileName;
						                System.out.println("✅ [update] saved " + statusDir + newFileName);
						            } catch (Exception fileEx) {
						                fileEx.printStackTrace();
						                uploadFiles[i] = oldFile;
						            }
						        } else {
						            uploadFiles[i] = oldFile;
						        }
						    }
						    obj.setUpload_files(uploadFiles);
						}
						
						String qryDesignStatus =
						          "INSERT INTO design_status " +
						                    "(design_id_fk, drawing_no, stage_fk, " +
						                    "submitted_by_authority, submitted_by_department, submitted_by_official, " +
						                    "submitted_to_authority, submitted_to_department, submitted_to_official, " +
						                    "submssion_purpose, correspondence, submitted_date, remarks, latest, upload_file) " +   
						                    "VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)";  

						for(int si = 0; si < obj.getStage_fks().length; si++) {
							System.out.println("🔍 correspondences array: " + java.util.Arrays.toString(obj.getCorrespondences()));
							System.out.println("🔍 sub_drawing_nos length: " + obj.getSub_drawing_nos().length);
						    final int idx = si;
						    KeyHolder statusKeyHolder = new GeneratedKeyHolder();
						    jdbcTemplate.update(new PreparedStatementCreator() {
						        @Override
						        public PreparedStatement createPreparedStatement(Connection con) throws SQLException {
						             PreparedStatement ps = con.prepareStatement(
						                     qryDesignStatus,
						                     new String[]{"id"});

						            int k = 1;

						             ps.setInt(k++, Integer.parseInt(obj.getDesign_id()));
						             String drawingNoStr = (obj.getSub_drawing_nos() != null && obj.getSub_drawing_nos().length > idx)
						            	        ? obj.getSub_drawing_nos()[idx] : null;
						            	ps.setString(k++, (drawingNoStr == null || drawingNoStr.trim().isEmpty()) ? null : drawingNoStr.trim());
						             ps.setString(k++, (obj.getStage_fks() != null && obj.getStage_fks().length > idx) ? obj.getStage_fks()[idx] : null);
						            ps.setString(k++, (obj.getSubmitted_by_authority() != null && obj.getSubmitted_by_authority().length > idx) ? obj.getSubmitted_by_authority()[idx] : null);
						            ps.setString(k++, (obj.getSubmitted_by_department() != null && obj.getSubmitted_by_department().length > idx) ? obj.getSubmitted_by_department()[idx] : null);
						            ps.setString(k++, (obj.getSubmitted_by_official() != null && obj.getSubmitted_by_official().length > idx) ? obj.getSubmitted_by_official()[idx] : null);
						            ps.setString(k++, (obj.getSubmitted_to_authority() != null && obj.getSubmitted_to_authority().length > idx) ? obj.getSubmitted_to_authority()[idx] : null);
						            ps.setString(k++, (obj.getSubmitted_to_department() != null && obj.getSubmitted_to_department().length > idx) ? obj.getSubmitted_to_department()[idx] : null);
						            ps.setString(k++, (obj.getSubmitted_to_official() != null && obj.getSubmitted_to_official().length > idx) ? obj.getSubmitted_to_official()[idx] : null);
						            String purposeVal = (obj.getSubmssion_purposes() != null && obj.getSubmssion_purposes().length > idx)
						                    ? obj.getSubmssion_purposes()[idx] : null;
						            if (purposeVal != null && purposeVal.trim().isEmpty()) {
						                purposeVal = null;
						            }
						            ps.setString(k++, purposeVal);
						            ps.setString(k++, (obj.getCorrespondences() != null && obj.getCorrespondences().length > idx) ? obj.getCorrespondences()[idx] : null);   // ← new
						            if (obj.getSubmitted_dates() != null && obj.getSubmitted_dates().length > idx && obj.getSubmitted_dates()[idx] != null && !obj.getSubmitted_dates()[idx].isEmpty()) {
						                ps.setDate(k++, java.sql.Date.valueOf(obj.getSubmitted_dates()[idx]));
						            } else {
						                ps.setNull(k++, java.sql.Types.DATE);
						            }
						            ps.setString(k++, (obj.getStatus_remarks_arr() != null && obj.getStatus_remarks_arr().length > idx) ? obj.getStatus_remarks_arr()[idx] : null);
						            ps.setString(k++, (obj.getLatest() != null && obj.getLatest().length > idx && obj.getLatest()[idx] != null && !obj.getLatest()[idx].trim().isEmpty()) ? obj.getLatest()[idx] : "No");
						            ps.setString(k++, (obj.getUpload_files() != null && obj.getUpload_files().length > idx) ? obj.getUpload_files()[idx] : null);

						            return ps;
						        }
						    }, statusKeyHolder);
					        String newStatusId = String.valueOf(statusKeyHolder.getKey().intValue());
					        generatedStatusIds.add(newStatusId);
					        System.out.println("Inserted design_status idx=" + idx + " → new id=" + newStatusId);
					    }
					}
	
					// Step 4: Map design_status_ids from JS (row index) to real generated DB ids
					// JS sends rowId like "1","2" which is StatusRow position (1-based from c:forEach)
					// generatedStatusIds is 0-based, so rowId "1" → index 0
					if(obj.getDesign_status_ids() != null && obj.getDesign_status_ids().length > 0) {
					    for(int ri = 0; ri < obj.getDesign_status_ids().length; ri++) {
					        try {
					            int rowIndex = Integer.parseInt(obj.getDesign_status_ids()[ri].trim());
					            // rowIndex from JS is 1-based (StatusRow1, StatusRow2...)
					            // subtract 1 to get 0-based index into generatedStatusIds
					            int zeroBasedIndex = rowIndex - 1;
					            if(zeroBasedIndex >= 0 && zeroBasedIndex < generatedStatusIds.size()) {
					                obj.getDesign_status_ids()[ri] = generatedStatusIds.get(zeroBasedIndex);
					                System.out.println("Mapped revision rowIndex=" + rowIndex + " → statusId=" + obj.getDesign_status_ids()[ri]);
					            } else {
					                obj.getDesign_status_ids()[ri] = null;
					                System.out.println("No mapping found for rowIndex=" + rowIndex);
					            }
					        } catch(NumberFormatException e) {
					            System.out.println("Could not parse design_status_id: " + obj.getDesign_status_ids()[ri]);
					            obj.getDesign_status_ids()[ri] = null;
					        }
					    }
					}
	
					// Step 5: Insert design_revisions with correct mapped status IDs
					/*if(obj.getRevisions() != null && obj.getRevisions().length > 0) {
					    String qryDesignRevision = "INSERT INTO design_revisions (design_id_fk,revision,drawing_no,correspondence_letter_no,revision_date,"
					            + "revision_status_fk,[current],remarks,upload_file,design_status_id) VALUES(?,?,?,?,?,?,?,?,?,?)";
	
					    jdbcTemplate.batchUpdate(qryDesignRevision, new BatchPreparedStatementSetter() {
					        @Override
					        public void setValues(PreparedStatement ps, int i) throws SQLException {
					            try {
					                int k = 1;
					                ps.setString(k++, obj.getDesign_id());
					                ps.setString(k++, (obj.getRevisions() != null && obj.getRevisions().length > i) ? obj.getRevisions()[i] : null);
					                ps.setString(k++, (obj.getDrawing_nos() != null && obj.getDrawing_nos().length > i) ? obj.getDrawing_nos()[i] : null);
					                ps.setString(k++, (obj.getCorrespondence_letter_nos() != null && obj.getCorrespondence_letter_nos().length > i) ? obj.getCorrespondence_letter_nos()[i] : null);
					                ps.setString(k++, DateParser.parse((obj.getRevision_dates() != null && obj.getRevision_dates().length > i) ? obj.getRevision_dates()[i] : null));
					                ps.setString(k++, (obj.getRevision_status_fks() != null && obj.getRevision_status_fks().length > i) ? obj.getRevision_status_fks()[i] : null);
					                ps.setString(k++, (obj.getCurrents() != null && obj.getCurrents().length > i) ? obj.getCurrents()[i] : null);
					                ps.setString(k++, (obj.getRemarkss() != null && obj.getRemarkss().length > i) ? obj.getRemarkss()[i] : null);
	
					                // file upload
					                String docFileName = null;
					                if(obj.getUploadFiles() != null && obj.getUploadFiles().length > i) {
					                    MultipartFile multipartFile = obj.getUploadFiles()[i];
					                    if(multipartFile != null && !multipartFile.isEmpty() && multipartFile.getSize() > 0) {
					                        String saveDirectory = CommonConstants.DESIGN_REVISION_FILES;
					                        String originalFileName = multipartFile.getOriginalFilename();
					                        DateFormat df = new SimpleDateFormat("ddMMyy-HHmm-ssSSS");
					                        String fileNameNew = "Design-Revision-" + df.format(new Date()) + "."
					                                + originalFileName.substring(originalFileName.lastIndexOf(".") + 1);
					                        docFileName = fileNameNew;
					                        FileUploads.singleFileSaving(multipartFile, saveDirectory, fileNameNew);
					                    }
					                }
					                if(docFileName != null) {
					                    ps.setString(k++, docFileName);
					                } else {
					                    ps.setNull(k++, java.sql.Types.VARCHAR);
					                }
	
					                // design_status_id — already mapped to real DB id above
					                String mappedStatusId = (obj.getDesign_status_ids() != null && obj.getDesign_status_ids().length > i)
					                        ? obj.getDesign_status_ids()[i] : null;
					                System.out.println("Inserting revision i=" + i + " with design_status_id=" + mappedStatusId);
					                if(!StringUtils.isEmpty(mappedStatusId)) {
					                    ps.setString(k++, mappedStatusId);
					                } else {
					                    ps.setNull(k++, java.sql.Types.VARCHAR);
					                }
	
					            } catch(Exception e) {
					                e.printStackTrace();
					            }
					        }
	
					        @Override
					        public int getBatchSize() {
					            return (obj.getRevisions() != null) ? obj.getRevisions().length : 0;
					        }
					    });
					}*/
					
					String issueId = null;
					if(!StringUtils.isEmpty(obj.getIs_there_issue()) && obj.getIs_there_issue().equalsIgnoreCase("yes")){
						String issuesQry = "INSERT INTO issue(contract_id_fk,title,reported_by,priority_fk,category_fk,status_fk,date)VALUES(?,?,?,?,?,?,CURRENT_DATE)";				
						KeyHolder holder = new GeneratedKeyHolder();
						jdbcTemplate.update(new PreparedStatementCreator() {
							@Override
							public PreparedStatement createPreparedStatement(Connection connection) throws SQLException {
								PreparedStatement ps = connection.prepareStatement(issuesQry, Statement.RETURN_GENERATED_KEYS);
								int i = 1;
								ps.setString(i++, !StringUtils.isEmpty(obj.getContract_id_fk())?obj.getContract_id_fk():null);
								ps.setString(i++, obj.getIssue_description());
								ps.setString(i++, !StringUtils.isEmpty(obj.getCreated_by_user_id_fk())?obj.getCreated_by_user_id_fk():null);
								ps.setString(i++, !StringUtils.isEmpty(obj.getIssue_priority_id())?obj.getIssue_priority_id():null);
								ps.setString(i++, !StringUtils.isEmpty(obj.getIssue_category_id())?obj.getIssue_category_id():null);
								ps.setString(i++, "Raised");
								return ps;
							}
						}, holder);
	
						issueId = String.valueOf(holder.getKey().longValue());				
					}else{
						issueId = null;
					}
					FormHistory formHistory = new FormHistory();
					formHistory.setCreated_by_user_id_fk(obj.getCreated_by_user_id_fk());
					formHistory.setUser(obj.getDesignation()+" - "+obj.getUser_name());
					formHistory.setModule_name_fk("Design");
					formHistory.setForm_name("Update Design");
					formHistory.setForm_action_type("Update");
					formHistory.setForm_details("Design "+obj.getDesign_id() + " Updated");
					formHistory.setContract_id_fk(obj.getContract_id_fk());
					
					boolean history_flag = formsHistoryDao.saveFormHistory(formHistory);
					/********************************************************************************/
					
					String messageQry = "INSERT INTO messages (message,user_id_fk,redirect_url,created_date,message_type)"
							+ "VALUES" + "(:message,:user_id_fk,:redirect_url,CURRENT_TIMESTAMP,:message_type)";	
					String executives=getDDExecutives(obj.getProject_id_fk());
					
					if(!StringUtils.isEmpty(executives)) {
	
						String [] SplitStr=executives.split(",");
							
						for(int i=0;i<SplitStr.length;i++)
						{
							Messages msgObj = new Messages();
							msgObj.setUser_id_fk(SplitStr[i]);
							msgObj.setMessage("A new Design & Drawing against "+obj.getProject_id_fk()+" has been updated");
							msgObj.setRedirect_url("/get-design/"+obj.getDesign_id());
							msgObj.setMessage_type("Design & Drawing");	
							BeanPropertySqlParameterSource paramSource1 = new BeanPropertySqlParameterSource(msgObj);
							namedParamJdbcTemplate.update(messageQry, paramSource1);						
						}
						
						Messages msgObj = new Messages();
						msgObj.setUser_id_fk(obj.getHod());
						msgObj.setMessage("A new Design & Drawing against "+obj.getProject_id_fk()+" has been updated");
						msgObj.setRedirect_url("/get-design/"+obj.getDesign_id());
						msgObj.setMessage_type("Design & Drawing");	
						BeanPropertySqlParameterSource paramSource1 = new BeanPropertySqlParameterSource(msgObj);
						namedParamJdbcTemplate.update(messageQry, paramSource1);
						
						Messages msgObj1 = new Messages();
						msgObj1.setUser_id_fk(obj.getDy_hod());
						msgObj1.setMessage("A new Design & Drawing against "+obj.getProject_id_fk()+" has been updated");
						msgObj1.setRedirect_url("/get-design/"+obj.getDesign_id());
						msgObj1.setMessage_type("Design & Drawing");	
						BeanPropertySqlParameterSource paramSource2 = new BeanPropertySqlParameterSource(msgObj1);
						namedParamJdbcTemplate.update(messageQry, paramSource2);					
					}				
					
					
					
					
				}
	
				transactionManager.commit(status);
			}catch(Exception e){ 
				transactionManager.rollback(status);
				e.printStackTrace();
				throw new Exception(e);
			}			
			return obj.getDesign_seq_id();
		}
	
		@Override
		public int uploadDesigns(List<Design> designsList) throws Exception {
			int count = 0;
			boolean flag = false;
			try {
				NamedParameterJdbcTemplate namedParamJdbcTemplate = new NamedParameterJdbcTemplate(dataSource);
				String qry = "INSERT INTO design (project_id_fk,contract_id_fk,department_id_fk,hod,dy_hod,prepared_by_id_fk,consultant_contract_id_fk,proof_consultant_contract_id_fk,"
						+ "structure_type_fk,drawing_type_fk,contractor_drawing_no,mrvc_drawing_no,division_drawing_no,hq_drawing_no,drawing_title,"
						+ "gfc_released,required_date,remarks," + 
						"structure_id_fk,approving_railway,approval_authority_fk) "
						+ "VALUES(:project_id_fk,:contract_id_fk,:department_id_fk,:hod,:dy_hod,:prepared_by_id_fk,:consultant_contract_id_fk,:proof_consultant_contract_id_fk,:structure_type_fk"
						+ ",:drawing_type_fk,:contractor_drawing_no,:mrvc_drawing_no,:division_drawing_no,:hq_drawing_no,:drawing_title,"
						+ ":gfc_released,:required_date,:remarks,"
						+ ":structure_id_fk,:approving_railway,:approval_authority_fk)";
				
				for (Design obj : designsList) {
					/*String department = null;
					if(!StringUtils.isEmpty(obj.getDepartment_id_fk())) { 
					  String deptqry ="SELECT department from department where department_name = ?"; 
					  department = (String)jdbcTemplate.queryForObject( deptqry,new Object[]{obj.getDepartment_id_fk()} ,String.class); 
					}
					obj.setDepartment_id_fk(department);*/
					 
					if(!StringUtils.isEmpty(obj.getPrepared_by_id_fk())) {
						String preparedByQry = "INSERT INTO design_prepared_by (prepared_by) SELECT * FROM (SELECT ?) AS tmp "
								+ "WHERE NOT EXISTS ( SELECT prepared_by FROM design_prepared_by WHERE prepared_by = ? offset 0 rows  fetch next 1 rows only )";
						jdbcTemplate.update( preparedByQry, new Object[] {obj.getPrepared_by_id_fk(),obj.getPrepared_by_id_fk()});
					}
					
					/*if(!StringUtils.isEmpty(obj.getStructure_type_fk())) {
						String stQry = "INSERT INTO structure_type (structure_type) SELECT * FROM (SELECT ?) AS tmp "
								+ "WHERE NOT EXISTS ( SELECT structure_type FROM structure_type WHERE structure_type = ? offset 0 rows  fetch next 1 rows only )";
						jdbcTemplate.update( stQry, new Object[] {obj.getStructure_type_fk(),obj.getStructure_type_fk()});
					}*/
					
					if(!StringUtils.isEmpty(obj.getDrawing_type_fk())) {
						String dtQry = "INSERT INTO drawing_type (drawing_type) SELECT * FROM (SELECT ?) AS tmp "
								+ "WHERE NOT EXISTS ( SELECT drawing_type FROM drawing_type WHERE drawing_type = ? offset 0 rows  fetch next 1 rows only )";
						jdbcTemplate.update( dtQry, new Object[] {obj.getDrawing_type_fk(),obj.getDrawing_type_fk()});
					}
					
					
					SqlParameterSource paramSource = new BeanPropertySqlParameterSource(obj);
				    KeyHolder keyHolder = new GeneratedKeyHolder();
				    count = namedParamJdbcTemplate.update(qry, paramSource, keyHolder);
				    //return keyHolder.getKey().intValue();
	
					//BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(obj);		 
					//int count = namedParamJdbcTemplate.update(qry, paramSource);		
				    String designId = null;
					if(count > 0) {
						 designId = String.valueOf(keyHolder.getKey().intValue());
						 flag = true;
					}
					obj.setDesign_id(designId);
					
					
					if(flag && !StringUtils.isEmpty(obj.getDesignRevisions())) {
						String qryDesignRevision = "INSERT INTO design_revisions (design_id_fk,revision,revision_date,revision_status_fk,remarks) VALUES(?,?,?,?,?)";
						
						int[] counts = jdbcTemplate.batchUpdate(qryDesignRevision,
					            new BatchPreparedStatementSetter() {
									@Override
									public void setValues(PreparedStatement ps, int i) throws SQLException {
										try {										
											String revision = obj.getDesignRevisions().get(i).getRevision();
											String revision_date = obj.getDesignRevisions().get(i).getRevision_date();
											//String consultant_submission = obj.getDesignRevisions().get(i).getConsultant_submission();
											//String mrvc_reviewed = obj.getDesignRevisions().get(i).getMrvc_reviewed();
											//String divisional_approval = obj.getDesignRevisions().get(i).getDivisional_approval();
											//String hq_approval = obj.getDesignRevisions().get(i).getHq_approval();
											String revision_status_fk = obj.getDesignRevisions().get(i).getRevision_status_fk();
											String remarks = obj.getDesignRevisions().get(i).getRemarks();
											
											if(!StringUtils.isEmpty(revision_status_fk)) {
												String dtQry = "INSERT INTO revision_status (revision_status) SELECT * FROM (SELECT ?) AS tmp "
														+ "WHERE NOT EXISTS ( SELECT revision_status FROM revision_status WHERE revision_status = ? offset 0 rows  fetch next 1 rows only )";
												jdbcTemplate.update( dtQry, new Object[] {revision_status_fk,revision_status_fk});
											}
											
											int k = 1;
											ps.setString(k++, obj.getDesign_id());
											ps.setString(k++,!StringUtils.isEmpty(revision)?revision:null);
											ps.setString(k++,DateParser.parse(!StringUtils.isEmpty(revision_date)?revision_date:null));
											/*ps.setString(k++,DateParser.parse(!StringUtils.isEmpty(consultant_submission)?consultant_submission:null));
											ps.setString(k++,DateParser.parse(!StringUtils.isEmpty(mrvc_reviewed)?mrvc_reviewed:null));
											ps.setString(k++,DateParser.parse(!StringUtils.isEmpty(divisional_approval)?divisional_approval:null));
											ps.setString(k++,DateParser.parse(!StringUtils.isEmpty(hq_approval)?hq_approval:null));*/
											ps.setString(k++,!StringUtils.isEmpty(revision_status_fk)?revision_status_fk:null);
											ps.setString(k++,!StringUtils.isEmpty(remarks)?remarks:null);
										
										} catch (Exception e) {
											
										}
									}
									@Override
									public int getBatchSize() {
										return obj.getDesignRevisions().size();
								}
						  });
					}
					
				}
				
				count = designsList.size();
			}catch(Exception e){ 
				e.printStackTrace();
				throw new Exception(e);
			}
			return count;
		}
	
		@Override
		public List<Design> getHodListFilter(Design obj) throws Exception {
			List<Design> objsList = null;
			try {
				String qry ="select user_id,u.designation as hod,u.user_name from design d "
						+ " left join [user] u on d.hod = u.user_id "
						+ " where hod is not null and hod <> '' ";
					
				int arrSize = 0;
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
					qry = qry + " and project_id_fk = ?";
					arrSize++;
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {
					qry = qry + " and contract_id_fk = ?";
					arrSize++;
				}	
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_id_fk())) {
					qry = qry + " and department_id_fk = ?";
					arrSize++;
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getHod())) {
					qry = qry + " and hod = ?";
					arrSize++;
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStructure_type_fk())) {
					qry = qry + " and structure_type_fk = ?";
					arrSize++;
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDrawing_type_fk())) {
					qry = qry + " and drawing_type_fk = ?";
					arrSize++;
				}
				qry = qry + " group by user_id,u.designation,u.user_name  ORDER BY case when u.designation='ED Civil' then 1  " + 
						"   when u.designation='CPM I' then 2  " + 
						"   when u.designation='CPM II' then 3 " + 
						"   when u.designation='CPM III' then 4  " + 
						"   when u.designation='CPM V' then 5 " + 
						"   when u.designation='CE' then 6  " + 
						"   when u.designation='ED S&T' then 7  " + 
						"   when u.designation='CSTE' then 8 " + 
						"   when u.designation='GM Electrical' then 9 " + 
						"   when u.designation='CEE Project I' then 10 " + 
						"   when u.designation='CEE Project II' then 11 " + 
						"   when u.designation='ED Finance & Planning' then 12 " + 
						"   when u.designation='AGM Civil' then 13 " + 
						"   when u.designation='DyCPM Civil' then 14 " + 
						"   when u.designation='DyCPM III' then 15 " + 
						"   when u.designation='DyCPM V' then 16 " + 
						"   when u.designation='DyCE EE' then 17 " + 
						"   when u.designation='DyCE Badlapur' then 18 " + 
						"   when u.designation='DyCPM Pune' then 19 " + 
						"   when u.designation='DyCE Proj' then 20 " + 
						"   when u.designation='DyCEE I' then 21 " + 
						"   when u.designation='DyCEE Projects' then 22 " + 
						"   when u.designation='DyCEE PSI' then 23 " + 
						"   when u.designation='DyCSTE I' then 24 " + 
						"   when u.designation='DyCSTE IT' then 25 " + 
						"   when u.designation='DyCSTE Projects' then 26 " + 
						"   when u.designation='XEN Consultant' then 27 " + 
						"   when u.designation='AEN Adhoc' then 28 " + 
						"   when u.designation='AEN Project' then 29 " + 
						"   when u.designation='AEN P-Way' then 30 " + 
						"   when u.designation='AEN' then 31 " + 
						"   when u.designation='Sr Manager Signal' then 32  " + 
						"   when u.designation='Manager Signal' then 33 " + 
						"   when u.designation='Manager Civil' then 34  " + 
						"   when u.designation='Manager OHE' then 35 " + 
						"   when u.designation='Manager GS' then 36 " + 
						"   when u.designation='Manager Finance' then 37 " + 
						"   when u.designation='Planning Manager' then 38 " + 
						"   when u.designation='Manager Project' then 39 " + 
						"   when u.designation='Manager' then 40  " + 
						"   when u.designation='SSE' then 41 " + 
						"   when u.designation='SSE Project' then 42 " + 
						"   when u.designation='SSE Works' then 43 " + 
						"   when u.designation='SSE Drg' then 44 " + 
						"   when u.designation='SSE BR' then 45 " + 
						"   when u.designation='SSE P-Way' then 46 " + 
						"   when u.designation='SSE OHE' then 47 " + 
						"   when u.designation='SPE' then 48 " + 
						"   when u.designation='PE' then 49 " + 
						"   when u.designation='JE' then 50 " + 
						"   when u.designation='Demo-HOD-Elec' then 51 " + 
						"   when u.designation='Demo-HOD-Engg' then 52 " + 
						"   when u.designation='Demo-HOD-S&T' then 53 " + 
						" " + 
						"   end asc " + 
						"";
				
				Object[] pValues = new Object[arrSize];
				int i = 0;
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
					pValues[i++] = obj.getProject_id_fk();
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {
					pValues[i++] = obj.getContract_id_fk();
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_id_fk())) {
					pValues[i++] = obj.getDepartment_id_fk();
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getHod())) {
					pValues[i++] = obj.getHod();
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStructure_type_fk())) {
					pValues[i++] = obj.getStructure_type_fk();
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDrawing_type_fk())) {
					pValues[i++] = obj.getDrawing_type_fk();
				}
				
				objsList = jdbcTemplate.query( qry,pValues, new BeanPropertyRowMapper<Design>(Design.class));
				
			}catch(Exception e){ 
				throw new Exception(e);
			}
			return objsList;
		}
	
		@Override
		public List<Design> getDepartmentListFilter(Design obj) throws Exception {
			List<Design> objsList = null;
			try {
				String qry ="select department_id_fk,department_name from design "  
						+"LEFT OUTER JOIN department ON department_id_fk = department "
						+ " where department_id_fk is not null and department_id_fk <> '' ";
					
				int arrSize = 0;
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
					qry = qry + " and project_id_fk = ?";
					arrSize++;
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {
					qry = qry + " and contract_id_fk = ? ";
					arrSize++;
				}	
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_id_fk())) {
					qry = qry + " and department_id_fk = ? ";
					arrSize++;
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getHod())) {
					qry = qry + " and hod = ? ";
					arrSize++;
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStructure_type_fk())) {
					qry = qry + " and structure_type_fk = ? ";
					arrSize++;
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDrawing_type_fk())) {
					qry = qry + " and drawing_type_fk = ? ";
					arrSize++;
				}
				qry = qry + " group by department_id_fk,department_name";
				
				Object[] pValues = new Object[arrSize];
				int i = 0;
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
					pValues[i++] = obj.getProject_id_fk();
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {
					pValues[i++] = obj.getContract_id_fk();
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_id_fk())) {
					pValues[i++] = obj.getDepartment_id_fk();
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getHod())) {
					pValues[i++] = obj.getHod();
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStructure_type_fk())) {
					pValues[i++] = obj.getStructure_type_fk();
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDrawing_type_fk())) {
					pValues[i++] = obj.getDrawing_type_fk();
				}
				
				objsList = jdbcTemplate.query( qry,pValues, new BeanPropertyRowMapper<Design>(Design.class));
				
			}catch(Exception e){ 
				throw new Exception(e);
			}
			return objsList;
		}
	
		@Override
		public List<Design> getContractListFilter(Design obj) throws Exception {
			List<Design> objsList = null;
			try {
				String qry ="select distinct d.contract_id_fk,contract_name,contract_short_name "
						+ "from design d "  
						+"LEFT OUTER JOIN contract c ON d.contract_id_fk = c.contract_id "
						+"left join contractor c1 on c1.contractor_id=c.contractor_id_fk "
						+ " where d.contract_id_fk is not null and d.contract_id_fk <> '' ";
					
				int arrSize = 0;
				
				if("Contractor".compareTo(obj.getUser_role_code())==0 && !StringUtils.isEmpty(obj.getUser_role_code())) {
					qry = qry + " and contractor_name=? "; 
					arrSize++;
				}
				
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
					qry = qry + " and d.project_id_fk = ? ";
					arrSize++;
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {
					qry = qry + " and contract_id_fk = ANY(string_to_array(?, ','))";
					arrSize++;
				}	
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_id_fk())) {
					qry = qry + " and department_id_fk = ? ";
					arrSize++;
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getHod())) {
					qry = qry + " and hod = ?";
					arrSize++;
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStructure_type_fk())) {
					qry = qry + " and structure_type_fk = ANY(string_to_array(?, ','))"; 
					arrSize++;
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDrawing_type_fk())) {
					qry = qry + " and drawing_type_fk = ANY(string_to_array(?, ','))"; 
					arrSize++;
				}
				qry = qry + " group by d.contract_id_fk,contract_name,contract_short_name";
				
				Object[] pValues = new Object[arrSize];
				int i = 0;
				
				if("Contractor".compareTo(obj.getUser_role_code())==0 && !StringUtils.isEmpty(obj.getUser_role_code())) {
					pValues[i++] = obj.getUser_name();
				}
				
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
					pValues[i++] = obj.getProject_id_fk();
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {
					pValues[i++] = obj.getContract_id_fk();
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_id_fk())) {
					pValues[i++] = obj.getDepartment_id_fk();
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getHod())) {
					pValues[i++] = obj.getHod();
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStructure_type_fk())) {
					pValues[i++] = obj.getStructure_type_fk();
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDrawing_type_fk())) {
					pValues[i++] = obj.getDrawing_type_fk();
				}
				
				objsList = jdbcTemplate.query( qry,pValues, new BeanPropertyRowMapper<Design>(Design.class));
				
			}catch(Exception e){ 
				throw new Exception(e);
			}
			return objsList;
		}
	
		@Override
		public List<Design> getStructureListFilter(Design obj) throws Exception {
			List<Design> objsList = null;
			try {
				String qry ="select distinct d.structure_type_fk "
						+ "from design d "  
						+"LEFT OUTER JOIN contract c ON d.contract_id_fk = c.contract_id "
						+"left join contractor c1 on c1.contractor_id=c.contractor_id_fk "
						+ " where d.contract_id_fk is not null and d.contract_id_fk <> '' ";
					
				int arrSize = 0;
				
				if("Contractor".compareTo(obj.getUser_role_code())==0 && !StringUtils.isEmpty(obj.getUser_role_code())) {
					qry = qry + " and contractor_name=? "; 
					arrSize++;
				}
				
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
					qry = qry + " and d.project_id_fk = ? ";
					arrSize++;
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {
					qry = qry + " and contract_id_fk = ANY(string_to_array(?, ','))";
					arrSize++;
				}	
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_id_fk())) {
					qry = qry + " and department_id_fk = ? ";
					arrSize++;
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getHod())) {
					qry = qry + " and hod = ?";
					arrSize++;
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStructure_type_fk())) {
					qry = qry + " and structure_type_fk = ANY(string_to_array(?, ','))";;
					arrSize++;
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDrawing_type_fk())) {
					qry = qry + " and drawing_type_fk = ANY(string_to_array(?, ','))"; 
					arrSize++;
				}
				qry = qry + " group by d.structure_type_fk";
				
				Object[] pValues = new Object[arrSize];
				int i = 0;
				
				if("Contractor".compareTo(obj.getUser_role_code())==0 && !StringUtils.isEmpty(obj.getUser_role_code())) {
					pValues[i++] = obj.getUser_name();
				}
				
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
					pValues[i++] = obj.getProject_id_fk();
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {
					pValues[i++] = obj.getContract_id_fk();
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_id_fk())) {
					pValues[i++] = obj.getDepartment_id_fk();
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getHod())) {
					pValues[i++] = obj.getHod();
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStructure_type_fk())) {
					pValues[i++] = obj.getStructure_type_fk();
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDrawing_type_fk())) {
					pValues[i++] = obj.getDrawing_type_fk();
				}
				
				objsList = jdbcTemplate.query( qry,pValues, new BeanPropertyRowMapper<Design>(Design.class));
				
			}catch(Exception e){ 
				throw new Exception(e);
			}
			return objsList;
		}
	
	
		@Override
		public List<Design> getDrawingTypeListFilter(Design obj) throws Exception {
			List<Design> objsList = null;
			try {
				String qry ="select drawing_type_fk from design where drawing_type_fk is not null and drawing_type_fk <> '' ";
					
				int arrSize = 0;
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
					qry = qry + " and project_id_fk = ?";
					arrSize++;
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {
					qry = qry + " and contract_id_fk = ANY(string_to_array(?, ','))"; 
					arrSize++;
				}	
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_id_fk())) {
					qry = qry + " and department_id_fk = ?";
					arrSize++;
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getHod())) {
					qry = qry + " and hod = ?";
					arrSize++;
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStructure_type_fk())) {
					qry = qry + " and structure_type_fk = ANY(string_to_array(?, ','))"; 
					arrSize++;
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDrawing_type_fk())) {
					qry = qry + " and drawing_type_fk = ANY(string_to_array(?, ','))"; 
					arrSize++;
				}
				qry = qry + " group by drawing_type_fk";
				
				Object[] pValues = new Object[arrSize];
				int i = 0;
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
					pValues[i++] = obj.getProject_id_fk();
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {
					pValues[i++] = obj.getContract_id_fk();
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_id_fk())) {
					pValues[i++] = obj.getDepartment_id_fk();
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getHod())) {
					pValues[i++] = obj.getHod();
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStructure_type_fk())) {
					pValues[i++] = obj.getStructure_type_fk();
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDrawing_type_fk())) {
					pValues[i++] = obj.getDrawing_type_fk();
				}
				
				objsList = jdbcTemplate.query( qry,pValues, new BeanPropertyRowMapper<Design>(Design.class));
				
			}catch(Exception e){ 
				throw new Exception(e);
			}
			return objsList;
		}
	
		@Override
		public List<Design> getWorksListFilter(Design obj) throws Exception {
			List<Design> objsList = null;
			try {
				String qry ="select distinct work_id as work_id_fk,w.work_short_name from design d "
						+ "LEFT JOIN work w on d.work_id_fk = w.work_id "
						+ "LEFT JOIN contract c ON w.work_id = c.work_id_fk "
						+ "left join contractor c1 on c1.contractor_id=c.contractor_id_fk "				
						+ "where d.work_id_fk is not null and d.work_id_fk <> '' ";
					
				int arrSize = 0;
				
				if("Contractor".compareTo(obj.getUser_role_code())==0 && !StringUtils.isEmpty(obj.getUser_role_code())) {
					qry = qry + " and contractor_name=? "; 
					arrSize++;
				}
				
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
					qry = qry + " and d.work_id_fk = ?";
					arrSize++;
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {
					qry = qry + " and contract_id_fk = ?";
					arrSize++;
				}	
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_id_fk())) {
					qry = qry + " and department_id_fk = ?";
					arrSize++;
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getHod())) {
					qry = qry + " and hod = ?";
					arrSize++;
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStructure_type_fk())) {
					qry = qry + " and structure_type_fk = ?";
					arrSize++;
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDrawing_type_fk())) {
					qry = qry + " and drawing_type_fk = ?";
					arrSize++;
				}
				qry = qry + " group by work_id,w.work_short_name";
				
				Object[] pValues = new Object[arrSize];
				int i = 0;
				
				if("Contractor".compareTo(obj.getUser_role_code())==0 && !StringUtils.isEmpty(obj.getUser_role_code())) {
					pValues[i++] = obj.getUser_name();
				}
				
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
					pValues[i++] = obj.getProject_id_fk();
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {
					pValues[i++] = obj.getContract_id_fk();
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_id_fk())) {
					pValues[i++] = obj.getDepartment_id_fk();
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getHod())) {
					pValues[i++] = obj.getHod();
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStructure_type_fk())) {
					pValues[i++] = obj.getStructure_type_fk();
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDrawing_type_fk())) {
					pValues[i++] = obj.getDrawing_type_fk();
				}
				
				objsList = jdbcTemplate.query( qry,pValues, new BeanPropertyRowMapper<Design>(Design.class));
				
			}catch(Exception e){ 
				throw new Exception(e);
			}
			return objsList;
		}
	
		@Override
		public List<Design> getProjectsListForDesignForm(Design obj) throws Exception {
			List<Design> objsList = null;
			try {
				String qry = "select project_id,project_name from project order by project_id asc";
				objsList = jdbcTemplate.query( qry, new BeanPropertyRowMapper<Design>(Design.class));			
			}catch(Exception e){ 
				throw new Exception(e);
			}
			return objsList;
		}
	
		@Override
		public List<Design> getWorkListForDesignForm(Design obj) throws Exception {
			List<Design> objsList = new ArrayList<Design>();
			try {
				String qry = "select work_id,work_name,work_short_name,project_id_fk,project_name "
						+ "from work w "
						+ "LEFT OUTER JOIN project p ON project_id_fk = project_id "
						+ "where work_id is not null ";
						
				int arrSize = 0;
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
					qry = qry + "and project_id_fk = ?";
					arrSize++;
				}
				
				qry = qry + " order by work_id asc";
				
				Object[] pValues = new Object[arrSize];
				
				int i = 0;
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
					pValues[i++] = obj.getProject_id_fk();
				}	
				
				objsList = jdbcTemplate.query( qry, pValues, new BeanPropertyRowMapper<Design>(Design.class));
				
			}catch(Exception e){ 
				e.printStackTrace();
				throw new Exception(e);
			}
			return objsList;
		}
	
		@Override
		public List<Design> getContractsListForDesignForm(Design obj) throws Exception {
		    List<Design> objsList = null;
		    try {
		        StringBuilder qry = new StringBuilder(
		            "SELECT contract_id, contract_name, contract_short_name, project_id_fk " +
		            "FROM contract WHERE contract_id IS NOT NULL"
		        );
	
		        List<Object> params = new ArrayList<>();
	
		        // ✅ Only add filter if project_id_fk is provided
		        if (obj != null && !StringUtils.isEmpty(obj.getProject_id_fk())) {
		            qry.append(" AND project_id_fk = ?");
		            params.add(obj.getProject_id_fk());
		        }
	
		        qry.append(" ORDER BY contract_id ASC");
		        objsList = jdbcTemplate.query(
		            qry.toString(),
		            params.toArray(),
		            new BeanPropertyRowMapper<>(Design.class)
		        );
	
		    } catch (Exception e) {
		        throw new Exception("Error fetching contracts list for design form", e);
		    }
		    return objsList;
		}
	
	
	@Override
		public boolean saveDesignDataUploadFile(Design design) throws Exception {
		    boolean flag = false;
		    TransactionDefinition def = new DefaultTransactionDefinition();
		    TransactionStatus status = transactionManager.getTransaction(def);
		    try {
		        NamedParameterJdbcTemplate template = new NamedParameterJdbcTemplate(dataSource);			 
		        String qry = "INSERT INTO design_data"
		                + "(uploaded_file, status, remarks, uploaded_by_user_id_fk, uploaded_on) "
		                + "VALUES "
		                + "( :uploaded_file, :status, :remarks, :uploaded_by_user_id_fk,CURRENT_TIMESTAMP)";	
		        BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(design);		 
		        KeyHolder keyHolder = new GeneratedKeyHolder();
		        int count = template.update(qry, paramSource, keyHolder, new String[]{"design_data_id"}); // <- fix: explicit key column
		        if(count > 0) {
		            String design_data_id = String.valueOf(keyHolder.getKey().intValue());
		            design.setDesign_data_id(design_data_id);
		            flag = true;
		            
		            MultipartFile file = design.getDesignFile();
		            if (null != file && !file.isEmpty() && file.getSize() > 0){
		                String saveDirectory = CommonConstants.DESIGN_UPLOADED_FILE_SAVING_PATH;
		                String fileName = design_data_id + "_" + file.getOriginalFilename();
		                FileUploads.singleFileSaving(file, saveDirectory, fileName);
		                
		                design.setUploaded_file(fileName);
		                String updateQry = "UPDATE design_data set uploaded_file= :uploaded_file "
		                        + "where design_data_id= CAST(:design_data_id AS integer)";
		                BeanPropertySqlParameterSource paramSource1 = new BeanPropertySqlParameterSource(design);		
		                template.update(updateQry, paramSource1);
		            }
		        }
		        transactionManager.commit(status);
		    } catch (Exception e) {
		        transactionManager.rollback(status);
		        throw new Exception(e);
		    }
		    return flag;
		}
		
	
		@Override
		public List<Design> getDesignUploadsList(Design obj) throws Exception {
			List<Design> objsList = null;
			try {
				String qry = "SELECT design_data_id, uploaded_file, dd.status, dd.remarks, uploaded_by_user_id_fk,  TO_CHAR(uploaded_on, 'DD-MM-YYYY HH24:MI:SS') as uploaded_on"
						+ ",uploaded_on as date from design_data dd " 
						+ "left join \"user\" u ON dd.uploaded_by_user_id_fk = u.user_id "
						+ "WHERE design_data_id is not null\r\n"
						+ "ORDER BY uploaded_on desc";
				
			    objsList = jdbcTemplate.query( qry, new BeanPropertyRowMapper<Design>(Design.class));
	
			}catch(Exception e){ 
				throw new Exception(e);
			}
			return objsList;
		}
		
		
		@Override
		public List<Design> getHodList(Design obj) throws Exception {
			List<Design> objsList = null;
			try {
				String qry ="SELECT u.user_id as hod,u.user_name,u.designation "
						+ "FROM [user] u " 
						+ "left join [user] u1 on u.reporting_to_id_srfk = u1.user_id "
						+ "LEFT JOIN department d on u.department_fk = d.department "
						+ "where  u.user_type_fk = ?  ";
				
				int arrSize = 1;
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDy_hod()) && !obj.getUser_role_code().equals(CommonConstants.ROLE_CODE_IT_ADMIN)) {
					qry = qry + " and u.user_id = ? ";
					arrSize++;
				}
				qry = qry + " ORDER BY case when u.designation='ED Civil' then 1  " + 
						"   when u.designation='CPM I' then 2  " + 
						"   when u.designation='CPM II' then 3 " + 
						"   when u.designation='CPM III' then 4  " + 
						"   when u.designation='CPM V' then 5 " + 
						"   when u.designation='CE' then 6  " + 
						"   when u.designation='ED S&T' then 7  " + 
						"   when u.designation='CSTE' then 8 " + 
						"   when u.designation='GM Electrical' then 9 " + 
						"   when u.designation='CEE Project I' then 10 " + 
						"   when u.designation='CEE Project II' then 11 " + 
						"   when u.designation='ED Finance & Planning' then 12 " + 
						"   when u.designation='AGM Civil' then 13 " + 
						"   when u.designation='DyCPM Civil' then 14 " + 
						"   when u.designation='DyCPM III' then 15 " + 
						"   when u.designation='DyCPM V' then 16 " + 
						"   when u.designation='DyCE EE' then 17 " + 
						"   when u.designation='DyCE Badlapur' then 18 " + 
						"   when u.designation='DyCPM Pune' then 19 " + 
						"   when u.designation='DyCE Proj' then 20 " + 
						"   when u.designation='DyCEE I' then 21 " + 
						"   when u.designation='DyCEE Projects' then 22 " + 
						"   when u.designation='DyCEE PSI' then 23 " + 
						"   when u.designation='DyCSTE I' then 24 " + 
						"   when u.designation='DyCSTE IT' then 25 " + 
						"   when u.designation='DyCSTE Projects' then 26 " + 
						"   when u.designation='XEN Consultant' then 27 " + 
						"   when u.designation='AEN Adhoc' then 28 " + 
						"   when u.designation='AEN Project' then 29 " + 
						"   when u.designation='AEN P-Way' then 30 " + 
						"   when u.designation='AEN' then 31 " + 
						"   when u.designation='Sr Manager Signal' then 32  " + 
						"   when u.designation='Manager Signal' then 33 " + 
						"   when u.designation='Manager Civil' then 34  " + 
						"   when u.designation='Manager OHE' then 35 " + 
						"   when u.designation='Manager GS' then 36 " + 
						"   when u.designation='Manager Finance' then 37 " + 
						"   when u.designation='Planning Manager' then 38 " + 
						"   when u.designation='Manager Project' then 39 " + 
						"   when u.designation='Manager' then 40  " + 
						"   when u.designation='SSE' then 41 " + 
						"   when u.designation='SSE Project' then 42 " + 
						"   when u.designation='SSE Works' then 43 " + 
						"   when u.designation='SSE Drg' then 44 " + 
						"   when u.designation='SSE BR' then 45 " + 
						"   when u.designation='SSE P-Way' then 46 " + 
						"   when u.designation='SSE OHE' then 47 " + 
						"   when u.designation='SPE' then 48 " + 
						"   when u.designation='PE' then 49 " + 
						"   when u.designation='JE' then 50 " + 
						"   when u.designation='Demo-HOD-Elec' then 51 " + 
						"   when u.designation='Demo-HOD-Engg' then 52 " + 
						"   when u.designation='Demo-HOD-S&T' then 53 " + 
						" " + 
						"   end asc " + 
						"" ;
	
				//qry = qry + " ORDER BY Field(u.designation, 'ED Civil','CPM I','CPM II','CPM III','CPM V','CE','ED S&T','CSTE','GM Electrical','GGM Civil','CEE Project I','CEE Project II','ED Finance & Planning')";
				Object[] pValues = new Object[arrSize];
				int i = 0;
				pValues[i++] = CommonConstants.USER_TYPE_HOD;
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDy_hod()) && !obj.getUser_role_code().equals(CommonConstants.ROLE_CODE_IT_ADMIN)) {
					pValues[i++] = obj.getDy_hod();
				}
				
				objsList = jdbcTemplate.query( qry,pValues, new BeanPropertyRowMapper<Design>(Design.class));
					
			}catch(Exception e){ 
				throw new Exception(e);
			}
			return objsList;
		}
	
		@Override
		public List<Design> getDyHodList(Design obj) throws Exception {
			List<Design> objsList = null;
			try {
				String qry ="SELECT u.user_id as dy_hod,u.user_name,u.designation "
						+ "FROM [user] u " 
						+ "left join [user] u1 on u.reporting_to_id_srfk = u1.user_id " 
						+ "where u.user_type_fk = ?  ";
				
				int arrSize = 1;
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getHod()) && !obj.getUser_role_code().equals(CommonConstants.ROLE_CODE_IT_ADMIN)) {
					qry = qry + " and u.reporting_to_id_srfk = ? ";
					arrSize++;
				}
				
				Object[] pValues = new Object[arrSize];
				int i = 0;
				pValues[i++] = CommonConstants.USER_TYPE_DYHOD;
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getHod()) && !obj.getUser_role_code().equals(CommonConstants.ROLE_CODE_IT_ADMIN)) {
					pValues[i++] = obj.getHod();
				}
					
				objsList = jdbcTemplate.query( qry,pValues, new BeanPropertyRowMapper<Design>(Design.class));
					
			}catch(Exception e){ 
				throw new Exception(e);
			}
			return objsList;
		}
	
		@Override
		public List<Design> getApprovingRailwayList() throws Exception {
		    List<Design> objsList = null;
		    try {
		        String qry = "SELECT railway_id from railway where railway_id in ('SWR','CR','Others') "
		                   + "order by case when railway_id='SWR' then 1 "
		                   + "when railway_id='CR' then 2 "
		                   + "when railway_id='Others' then 3 end asc";
		        objsList = jdbcTemplate.query(qry, new BeanPropertyRowMapper<Design>(Design.class));
		    } catch (Exception e) {
		        throw new Exception(e);
		    }
		    return objsList;
		}
	
		@Override
		public List<Design> getApprovalAuthority() throws Exception {
			List<Design> objsList = null;
			try {
				String qry = "SELECT approval_authority as approval_authority_fk from approval_authority where approval_authority is not null and approval_authority <> '' ";
			    objsList = jdbcTemplate.query( qry, new BeanPropertyRowMapper<Design>(Design.class));
			}catch(Exception e){ 
				throw new Exception(e);
			}
			return objsList;
		}
		
		@Override
		public List<Design> getStageByDrawingType(String drawingType) throws Exception {
	
		    String qry = "SELECT approval_authority AS stage_fk "
		               + "FROM drawing_approval_matrix "
		               + "WHERE drawing_type = ? "
		               + "AND approval_order IS NOT NULL "
		               + "ORDER BY approval_order";
	
		    return jdbcTemplate.query(
		            qry,
		            new Object[] { drawingType },
		            new BeanPropertyRowMapper<>(Design.class));
		}
		
		@Override
		public List<Design> getStage() throws Exception {
		    try {
		    	String qry = "SELECT DISTINCT approval_authority AS stage_fk, approval_order "
		    	           + "FROM drawing_approval_matrix "
		    	           + "WHERE approval_order IS NOT NULL "
		    	           + "ORDER BY approval_order";
		        return jdbcTemplate.query(qry, new BeanPropertyRowMapper<>(Design.class));
		    } catch (Exception e) {
		        throw new Exception(e);
		    }
		}
		
		@Override
		public List<Design> getSubmitted() throws Exception {
			List<Design> objsList = null;
			try {
				String qry = "SELECT design_status_submit from design_status_submit where design_status_submit is not null and design_status_submit <> ''  ";
			    objsList = jdbcTemplate.query( qry, new BeanPropertyRowMapper<Design>(Design.class));
			}catch(Exception e){ 
				throw new Exception(e);
			}
			return objsList;
		}
	
		@Override
		public List<Design> getSubmssionpurpose() throws Exception {
			List<Design> objsList = null;
			try {
				String qry = "SELECT submission_purpose from design_status_submission_purpose where submission_purpose is not null and submission_purpose <> '' ";
			    objsList = jdbcTemplate.query( qry, new BeanPropertyRowMapper<Design>(Design.class));
			}catch(Exception e){ 
				throw new Exception(e);
			}
			return objsList;
		}
	
		@Override
		public List<Design> getDesignFileType() throws Exception {
			List<Design> objsList = null;
			try {
				String qry = "SELECT design_file_type from design_file_type where design_file_type is not null and design_file_type <> '' ";
			    objsList = jdbcTemplate.query( qry, new BeanPropertyRowMapper<Design>(Design.class));
			}catch(Exception e){ 
				throw new Exception(e);
			}
			return objsList;
		}
	
		@Override
		public List<Design> getStructureId() throws Exception {
			List<Design> objsList = null;
			try {
				String qry = "SELECT structure from structure where structure is not null and structure <> '' group by structure ";
			    objsList = jdbcTemplate.query( qry, new BeanPropertyRowMapper<Design>(Design.class));
			}catch(Exception e){ 
				throw new Exception(e);
			}
			return objsList;
		}
	
		@Override
		public int uploadDesignsNew(List<Design> designsList) throws Exception {
			int count = 0;
			boolean flag = false;
			Connection con = null;
			PreparedStatement stmt = null;
			try {
				NamedParameterJdbcTemplate namedParamJdbcTemplate = new NamedParameterJdbcTemplate(dataSource);
				String qry = "INSERT INTO design (project_id_fk,contract_id_fk,department_id_fk,hod,dy_hod,prepared_by_id_fk,consultant_contract_id_fk,proof_consultant_contract_id_fk,"
						+ "structure_type_fk,drawing_type_fk,contractor_drawing_no,mrvc_drawing_no,division_drawing_no,hq_drawing_no,drawing_title,"
						+ "gfc_released,remarks," + 
						"approving_railway,approval_authority_fk,structure_id_fk,required_date,component,design_seq_id,\"3pvc\") "
						+ "VALUES(:project_id_fk,:contract_id_fk,:department_id_fk,:hod,:dy_hod,:prepared_by_id_fk,:consultant_contract_id_fk,:proof_consultant_contract_id_fk,:structure_type_fk"
						+ ",:drawing_type_fk,:mrvc_drawing_no,:mrvc_drawing_no,:division_drawing_no,:hq_drawing_no,:drawing_title,"
						+ ":gfc_released,:remarks,"
						+ ":approving_railway,:approval_authority_fk,:structure_id_fk,:required_date,:component,:design_seq_id,:threepvc)";
				
				String updateQry = "UPDATE design set contract_id_fk= :contract_id_fk, approving_railway= :approving_railway, department_id_fk= :department_id_fk,hod= :hod,"
						+ "dy_hod= :dy_hod,structure_type_fk= :structure_type_fk,structure_id_fk= :structure_id_fk,prepared_by_id_fk= :prepared_by_id_fk ,consultant_contract_id_fk= :consultant_contract_id_fk,"
						+ "proof_consultant_contract_id_fk= :proof_consultant_contract_id_fk,drawing_type_fk= :drawing_type_fk,drawing_title= :drawing_title,approval_authority_fk= :approval_authority_fk,"
						+ "required_date=:required_date,contractor_drawing_no= :contractor_drawing_no,mrvc_drawing_no= :mrvc_drawing_no,division_drawing_no= :division_drawing_no,"
						+ "hq_drawing_no= :hq_drawing_no,gfc_released= :gfc_released,remarks=:remarks,modified_by=:created_by_user_id_fk,modified_date=CURRENT_TIMESTAMP,\"3pvc\"=:Threepvc where design_seq_id= :design_seq_id ";
				for (Design obj : designsList) {
					
					if(!StringUtils.isEmpty(obj.getConsultant_contract_id_fk())) {
					String[] splitStr=obj.getConsultant_contract_id_fk().split(" - "); 
					obj.setConsultant_contract_id_fk(splitStr[0]);
					}
					
					if(!StringUtils.isEmpty(obj.getProof_consultant_contract_id_fk())) {
					String[] splitStr1=obj.getProof_consultant_contract_id_fk().split(" - "); 
					obj.setProof_consultant_contract_id_fk(splitStr1[0]);
					}
					
					
					
					/*String department = null;
					if(!StringUtils.isEmpty(obj.getDepartment_id_fk())) { 
					  String deptqry ="SELECT department from department where department_name = ?"; 
					  department = (String)jdbcTemplate.queryForObject( deptqry,new Object[]{obj.getDepartment_id_fk()} ,String.class); 
					}
					obj.setDepartment_id_fk(department);*/
					//String hod = getHod(obj.getHod());
					//String dyHod = getDyHod(obj.getDy_hod());
					//obj.setHod(hod);obj.setDy_hod(dyHod);
					if(!StringUtils.isEmpty(obj.getPrepared_by_id_fk())) {
						String preparedByQry = "INSERT INTO design_prepared_by (prepared_by) SELECT * FROM (SELECT ? AS tmp " + 
								"WHERE NOT EXISTS ( SELECT prepared_by FROM design_prepared_by WHERE prepared_by = ?  )) as tmp";
						jdbcTemplate.update( preparedByQry, new Object[] {obj.getPrepared_by_id_fk(),obj.getPrepared_by_id_fk()});
					}
					
					/*if(!StringUtils.isEmpty(obj.getStructure_type_fk())) {
						String stQry = "INSERT INTO structure_type (structure_type) SELECT * FROM (SELECT ?) AS tmp "
								+ "WHERE NOT EXISTS ( SELECT structure_type FROM structure_type WHERE structure_type = ? offset 0 rows  fetch next 1 rows only )";
						jdbcTemplate.update( stQry, new Object[] {obj.getStructure_type_fk(),obj.getStructure_type_fk()});
					}*/
					
					if(!StringUtils.isEmpty(obj.getDrawing_type_fk())) {
						String dtQry = "INSERT INTO drawing_type (drawing_type) SELECT * FROM (SELECT ? AS tmp "
								+ "WHERE NOT EXISTS ( SELECT drawing_type FROM drawing_type WHERE drawing_type = ? )) as tmp";
						jdbcTemplate.update( dtQry, new Object[] {obj.getDrawing_type_fk(),obj.getDrawing_type_fk()});
					}
					
					String designId = obj.getDesign_seq_id();
					if(!StringUtils.isEmpty(designId)) {
						obj.setDesign_id(getDesignId(obj));
						SqlParameterSource paramSource = new BeanPropertySqlParameterSource(obj);
					    count = namedParamJdbcTemplate.update(updateQry, paramSource);
					    if(count > 0) {
							 flag = true;
							 String deleteQryForDesignStatus = "UPDATE design_status set latest = 'No' where design_id_fk = :design_id";		 
							 paramSource = new BeanPropertySqlParameterSource(obj);		 
							 count = namedParamJdbcTemplate.update(deleteQryForDesignStatus, paramSource);
						}
					}else {
						
						String design_seq_id = getAutoGeneratedDesignId(obj);
						obj.setDesign_seq_id(design_seq_id);
						
						SqlParameterSource paramSource = new BeanPropertySqlParameterSource(obj);
					    KeyHolder keyHolder = new GeneratedKeyHolder();
					    count = namedParamJdbcTemplate.update(qry, paramSource, keyHolder);
					    designId = null;
						if(count > 0) {
							 designId = String.valueOf(keyHolder.getKey().intValue());
							 obj.setDesign_id(getDesignId(obj));
							 flag = true;
						}
					}
					
					
					if(flag) {
						con = dataSource.getConnection();
						//String qryDesignRevision = "INSERT INTO design_status (design_id_fk, stage_fk, submitted_by, submitted_to, submitted_date, submssion_purpose, latest) VALUES(?,?,?,?,?,?,?)";
						String qryDesignRevision = "INSERT INTO design_status (design_id_fk,drawing_no,stage_fk,submitted_by_authority,submitted_by_department,submitted_by_official"
					            + "submitted_to_authority,submitted_to_department,submitted_to_official,submssion_purpose,submitted_date, remarks,latest,upload_file) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)";
						stmt = con.prepareStatement(qryDesignRevision); 				
						String stage_fk = obj.getStage_fk();
						String submitted_date = obj.getSubmitted_date();
						String submitted_by = obj.getSubmitted_by();
						String submitted_to = obj.getSubmitted_to();
						String submssion_purpose = obj.getSubmission_purpose();
						if( !StringUtils.isEmpty(stage_fk)) {
								int k = 1;
								stmt.setString(k++, designId);
								stmt.setString(k++,!StringUtils.isEmpty(stage_fk)?stage_fk:null);
								stmt.setString(k++,!StringUtils.isEmpty(submitted_by)?submitted_by:null);
								stmt.setString(k++,!StringUtils.isEmpty(submitted_to)?submitted_to:null);
								stmt.setString(k++,DateParser.parse(!StringUtils.isEmpty(submitted_date)?submitted_date:null));
								stmt.setString(k++,!StringUtils.isEmpty(submssion_purpose)?submssion_purpose:null);
								stmt.setString(k++,(CommonConstants.YES ));
								stmt.addBatch();
						}
						stmt.executeBatch();
						DBConnectionHandler.closeJDBCResoucrs(con, stmt, null);
					}
					
				
					
					if (obj.getDesignRevisions() != null && !obj.getDesignRevisions().isEmpty()) {
	
					    // ------------------------------------------------------------
					    // STEP 1: FILTER ONLY ROWS HAVING DRAWING NUMBER
					    // ------------------------------------------------------------
					    List<Design> validList = new ArrayList<>();
	
					    for (Design rev : obj.getDesignRevisions()) {
					        if (rev.getDrawing_no() != null && !rev.getDrawing_no().trim().isEmpty()) {
					            validList.add(rev);   // keep only valid rows
					        }
					    }
	
					    // If no valid rows → nothing to insert
					    if (validList.isEmpty()) {
					        //System.out.println("No drawing numbers found. Skipping insert.");
					        return 0;
					    }
	
					    // ------------------------------------------------------------
					    // STEP 2: DELETE OLD RECORDS ONLY ONCE
					    // ------------------------------------------------------------
					    String designoldId = getDesignIdByNo(validList.get(0).getMrvc_drawing_no());
	
					    if (designoldId == null) {
					        throw new Exception("Design ID not found for drawing no: "
					                + validList.get(0).getMrvc_drawing_no());
					    }
	
					    jdbcTemplate.update("DELETE FROM design_revisions WHERE design_id_fk = ?", designoldId);
	
					    // ------------------------------------------------------------
					    // STEP 3: INSERT QUERY
					    // ------------------------------------------------------------
					    String qryDesignRevision =
					            "INSERT INTO design_revisions " +
					            "(design_id_fk,revision,revision_date,drawing_no,correspondence_letter_no,upload_file,revision_status_fk,[current],remarks) " +
					            "VALUES(?,?,?,?,?,?,?,?,?)";
	
					    // ------------------------------------------------------------
					    // STEP 4: BATCH INSERT ONLY VALID ROWS
					    // ------------------------------------------------------------
					    int[] counts = jdbcTemplate.batchUpdate(qryDesignRevision,
					        new BatchPreparedStatementSetter() {
	
					            @Override
					            public void setValues(PreparedStatement ps, int i) throws SQLException {
	
					                Design rev = validList.get(i);
	
					                String designId;
									try {
										designId = getDesignIdByNo(rev.getMrvc_drawing_no());
									} catch (Exception e) {
										// TODO Auto-generated catch block
										e.printStackTrace();
									}
	
					                if (designoldId == null) {
					                    throw new SQLException("Design ID not found for: "+ rev.getMrvc_drawing_no());
					                }
	
					                int k = 1;
	
					                ps.setString(k++, designoldId);
	
					                ps.setString(k++, hasText(rev.getRevision()) ? rev.getRevision() : null);
	
					                ps.setString(k++, hasText(rev.getRevision_date()) ? rev.getRevision_date() : null);
	
					                // drawing_no guaranteed present
					                ps.setString(k++, rev.getDrawing_no());
	
					                ps.setString(k++, hasText(rev.getCorrespondence_letter_no())
					                        ? rev.getCorrespondence_letter_no() : null);
	
					                if (hasText(rev.getUpload_file()))
					                    ps.setString(k++, rev.getUpload_file());
					                else
					                    ps.setNull(k++, Types.VARCHAR);
	
					                if (hasText(rev.getRevision_status_fk()))
					                    ps.setString(k++, rev.getRevision_status_fk());
					                else
					                    ps.setNull(k++, Types.VARCHAR);
	
					                ps.setString(k++, hasText(rev.getCurrent()) ? rev.getCurrent() : null);
	
					                ps.setString(k++, hasText(rev.getRemarks()) ? rev.getRemarks() : null);
					            }
	
					            @Override
					            public int getBatchSize() {
					                return validList.size();   // important: only valid rows
					            }
					        });
	
					    System.out.println("Inserted Rows Count: " + counts.length);
					}
						
					
					
				
					 
				}
				count = designsList.size();
			}catch(Exception e){ 
				e.printStackTrace();
				throw new Exception(e);
			}
			return count;
		}
		
		private boolean hasText(String val) {
		    return val != null && !val.trim().isEmpty();
		}
	
		private String getDesignId(Design obj){
			Design dObj = null;
			String designId = null;
			try {
				String qry ="select design_id from design where project_id_fk = ? and mrvc_drawing_no = ? " ;
				dObj = (Design)jdbcTemplate.queryForObject(qry, new Object[] {obj.getProject_id_fk(),obj.getMrvc_drawing_no()}, new BeanPropertyRowMapper<Design>(Design.class));
				designId = dObj.getDesign_id();
				return designId;
			}
			catch(Exception e){ 
				designId = null;
				return designId;
			}
		}
	
		private String getDyHod(String dy_hod) throws Exception {
			Design dObj = null;
			String userId = null;
			try {
				String qry ="select top 1 user_id FROM [user] where designation = ?" ;
				
				dObj = (Design)jdbcTemplate.queryForObject(qry, new Object[] {dy_hod}, new BeanPropertyRowMapper<Design>(Design.class));
				userId = dObj.getUser_id();
			}
			catch(Exception e){ 
				e.printStackTrace();
				throw new Exception(e);
			}
			return userId;
		}
	
		private String getHod(String hod) throws Exception {
			Design dObj = null;
			String userId = null;
			try {
				String qry ="select top 1 user_id FROM [user] where designation = ?" ;
				
				dObj = (Design)jdbcTemplate.queryForObject(qry, new Object[] {hod}, new BeanPropertyRowMapper<Design>(Design.class));
				userId = dObj.getUser_id();
			}
			catch(Exception e){ 
				e.printStackTrace();
				throw new Exception(e);
			}
			return userId;
		}
	
		@Override
		public List<Design> componentList() throws Exception {
			List<Design> objsList = null;
			try {
				String qry ="select distinct component from p6_activities";
					objsList = jdbcTemplate.query( qry, new BeanPropertyRowMapper<Design>(Design.class));	
			}catch(Exception e){ 
			throw new Exception(e);
			}
			return objsList;
		}
	
		@Override
		public List<Design> getComponentsforDesign(Design obj) throws Exception {
			List<Design> objsList = null;
			try {
				String qry ="select distinct component from p6_activities a left join structure s on s.structure_id=a.structure_id_fk where 0=0  ";
				int arrSize = 0;
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStructure_type_fk())) {
					qry = qry + " and s.structure_type_fk = ? ";
					arrSize++;
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStructure_id_fk())) {
					qry = qry + " and s.structure = ? ";
					arrSize++;
				}
				Object[] pValues = new Object[arrSize];
				
				int i = 0;
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStructure_type_fk())) {
					pValues[i++] = obj.getStructure_type_fk();
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStructure_id_fk())) {
					pValues[i++] = obj.getStructure_id_fk();
				}
					
				objsList = jdbcTemplate.query( qry,pValues, new BeanPropertyRowMapper<Design>(Design.class));	
			}catch(Exception e){ 
			throw new Exception(e);
			}
			return objsList;
		}
	
		@Override
		public List<Design> getStructureIdsforDesign(Design obj) throws Exception {
		    List<Design> objsList = null;
		    try {
		        String qry = "select distinct structure_id as structure_id_fk, structure_name from structure where 0=0 ";
		        int arrSize = 0;
		        if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStructure_type_fk())) {
		            qry = qry + " and structure_type_fk = ? ";
		            arrSize++;
		        }
		        if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {
		            qry = qry + " and contract_id_fk = ? ";
		            arrSize++;
		        }
		        Object[] pValues = new Object[arrSize];

		        int i = 0;
		        if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStructure_type_fk())) {
		            pValues[i++] = obj.getStructure_type_fk();
		        }
		        if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {
		            pValues[i++] = obj.getContract_id_fk();
		        }
		        objsList = jdbcTemplate.query(qry, pValues, new BeanPropertyRowMapper<Design>(Design.class));
		    } catch (Exception e) {
		        throw new Exception(e);
		    }
		    return objsList;
		}
		
		@Override
		public List<Design> getDesignRevisions(Design obj) throws Exception {
			List<Design> objsList = null;
			try {
				String qry ="select distinct d.design_seq_id , design_revisions_id,drawing_no,correspondence_letter_no,upload_file,	design_id_fk,	revision,	revision_date,	revision_status_fk,	[current],	ds.remarks " + 
						"" + 
						"from design d  " + 
						"LEFT OUTER JOIN contract c ON d.contract_id_fk = c.contract_id  " + 
						"LEFT OUTER JOIN contract c1 ON d.consultant_contract_id_fk = c1.contract_id  " + 
						"LEFT OUTER JOIN contract c2 ON d.proof_consultant_contract_id_fk = c2.contract_id  " + 
						"LEFT OUTER JOIN project p  ON d.project_id_fk  =  p.project_id  " + 
						"left outer join [user] u  ON d.hod  =  u.user_id  " + 
						"left outer join [user] u1  ON d.dy_hod  =  u1.user_id  " + 
						"LEFT OUTER JOIN department dt  ON d.department_id_fk  =  dt.department   " + 
						"left join design_revisions ds on d.design_id = ds.design_id_fk  where design_id_fk is not null ";
					
				int arrSize = 0;
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
					qry = qry + " and d.project_id_fk = ?";
					arrSize++;
				}	
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {
					qry = qry + " and contract_id_fk = ?";
					arrSize++;
				}	
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_id_fk())) {
					qry = qry + " and department_id_fk = ?";
					arrSize++;
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getHod())) {
					qry = qry + " and hod = ?";
					arrSize++;
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStructure_type_fk())) {
					qry = qry + " and structure_type_fk = ?";
					arrSize++;
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDrawing_type_fk())) {
					qry = qry + " and drawing_type_fk = ?";
					arrSize++;
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getSearchStr())) {
					qry = qry + " and (contract_id_fk like ? or c.contract_short_name like ? or d.drawing_title like ? or d.structure_type_fk like ?"
							+ " or drawing_type_fk like ? or d.contractor_drawing_no like ? or d.mrvc_drawing_no like ? or d.division_drawing_no like ? or d.hq_drawing_no like ? or d.design_seq_id like ?)";
					arrSize++;
					arrSize++;
					arrSize++;
					arrSize++;
					arrSize++;
					arrSize++;
					arrSize++;
					arrSize++;
					arrSize++;
					arrSize++;
				}
				
	
				Object[] pValues = new Object[arrSize];
				int i = 0;
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
					pValues[i++] = obj.getProject_id_fk();
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {
					pValues[i++] = obj.getContract_id_fk();
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_id_fk())) {
					pValues[i++] = obj.getDepartment_id_fk();
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getHod())) {
					pValues[i++] = obj.getHod();
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStructure_type_fk())) {
					pValues[i++] = obj.getStructure_type_fk();
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDrawing_type_fk())) {
					pValues[i++] = obj.getDrawing_type_fk();
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getSearchStr())) {		
					pValues[i++] = "%"+obj.getSearchStr()+"%";
					pValues[i++] = "%"+obj.getSearchStr()+"%";
					pValues[i++] = "%"+obj.getSearchStr()+"%";
					pValues[i++] = "%"+obj.getSearchStr()+"%";
					pValues[i++] = "%"+obj.getSearchStr()+"%";
					pValues[i++] = "%"+obj.getSearchStr()+"%";
					pValues[i++] = "%"+obj.getSearchStr()+"%";
					pValues[i++] = "%"+obj.getSearchStr()+"%";	
					pValues[i++] = "%"+obj.getSearchStr()+"%";
					pValues[i++] = "%"+obj.getSearchStr()+"%";
				}
				objsList = jdbcTemplate.query( qry,pValues, new BeanPropertyRowMapper<Design>(Design.class));
				
			}catch(Exception e){ 
				throw new Exception(e);
			}
			return objsList;
		}
		
		private int getDesignP6ActivitiesData(String taskcode) throws Exception
		{
			int cnt=0;
			try {
					String qry ="select distinct(count (*)) as cnt from designdrawingstatusremarks where task_code=?";
					cnt = (int) jdbcTemplate.queryForObject(qry, new Object[] { taskcode }, int.class);
				
			} catch (Exception e) {
				throw new Exception(e);
			}		
			return cnt;
		}
		
		
		private String getDesignIdByNo(String pmisdrawingno) throws Exception
		{
			String design_id=null;
			try {
					String qry ="select design_id from design where design_seq_id=?";
					design_id = (String) jdbcTemplate.queryForObject(qry, new Object[] { pmisdrawingno }, String.class);
				
			} catch (Exception e) {
				throw new Exception(e);
			}		
			return design_id;
		}	
	
		@Override
		public List<Design> getP6ActivitiesData(Design obj) throws Exception {
			List<Design> objsList = null;
			try {
				String qry ="select distinct p.task_code,p6_activity_id,s.structure,p.component,component_id as element,p6_activity_name as activity,p.scope,format(finish,'dd-MMM-yy') as target_date, " + 
						"dr.actual_date,dr.remarks from p6_activities p  " + 
						"left join structure s on s.structure_id=p.structure_id_fk  " + 
						"left join (select structure,component,element,activity,scope,target_date,actual_date,remarks,task_code from designdrawingstatusremarks where 0=0 and (actual_date!='' or remarks!='')) dr " + 
						"on dr.task_code=p.task_code  " + 
						"where 0=0 and structure_type_fk = 'design' ";
				int arrSize = 0;
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {
					qry = qry + " and p.contract_id_fk = ? ";
					arrSize++;
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStructure())) {
					qry = qry + " and s.structure = ? ";
					arrSize++;
				}
				
				Object[] pValues = new Object[arrSize];
				
				int i = 0;
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {
					pValues[i++] = obj.getContract_id_fk();
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStructure())) {
					pValues[i++] = obj.getStructure();
				}			
				qry=qry+" order by p6_activity_id asc";
				
				objsList = jdbcTemplate.query( qry,pValues, new BeanPropertyRowMapper<Design>(Design.class));	
			}catch(Exception e){ 
			throw new Exception(e);
			}
			return objsList;
		}
	
	
		@Override
		public boolean updateDesignStatusBulk(Design obj) throws Exception {
			Connection con = null;
			PreparedStatement insertStmt = null;
			PreparedStatement updateStmt = null;
			PreparedStatement updateRemarksActualDateQryStmt = null;
			boolean flag = false;
			try {
				con = dataSource.getConnection();
				String insertQry = "INSERT INTO designdrawingstatusremarks"
						+ "(structure,component,element,activity,scope,target_date,actual_date,remarks,task_code)"
						+ "VALUES"
						+ "(?,?,?,?,?,?,?,?,?)";
				
				String updateQry = "update designdrawingstatusremarks set remarks=?,actual_date=? where task_code=?";
				String updateRemarksActualDateQry = "update designdrawingstatusremarks set remarks='',actual_date='' where task_code=?";
		
				
				insertStmt = con.prepareStatement(insertQry,Statement.RETURN_GENERATED_KEYS);
				updateStmt = con.prepareStatement(updateQry);
				
				 updateRemarksActualDateQryStmt = con.prepareStatement(updateRemarksActualDateQry);
				
				int	arraySize = 0;
				  if( !StringUtils.isEmpty(obj.getActual_dates()) && obj.getActual_dates().length > 0 ||  !StringUtils.isEmpty(obj.getDesignremarks()) && obj.getDesignremarks().length > 0) 
				  {
					 obj.setActual_dates(CommonMethods.replaceEmptyByNullInSringArray(obj.getActual_dates())); 
					 if(arraySize < obj.getActual_dates().length) 
					 { 
						 arraySize= obj.getActual_dates().length; 
					 } 
					 obj.setDesignremarks(CommonMethods.replaceEmptyByNullInSringArray(obj.getDesignremarks())); 
					 if(arraySize < obj.getDesignremarks().length) 
					 { 
						 arraySize= obj.getDesignremarks().length; 
					 }				 
				 }
				
				for (int i = 0; i < arraySize; i++) 
				{				
					if( (obj.getActual_dates()[i]!="" && obj.getActual_dates()[i]!=null && obj.getActual_dates()[i]!="" && !StringUtils.isEmpty(obj.getActual_dates()[i])) || (obj.getDesignremarks()[i]!="" && obj.getDesignremarks()[i]!=null && obj.getDesignremarks()[i]!="" && !StringUtils.isEmpty(obj.getDesignremarks()[i])))
				    {
				            if(getDesignP6ActivitiesData(obj.getTaskcodes()[i])>0)
				            {
	
				            	
					            	updateStmt.setString(1, obj.getDesignremarks().length>0 ?obj.getDesignremarks()[i]:"");
					            	updateStmt.setString(2, obj.getActual_dates().length>0 ?obj.getActual_dates()[i]:"");
					            	updateStmt.setString(3, obj.getTaskcodes()[i]);
					            	updateStmt.executeUpdate();
				            	
				            }
				            else
				            {
							    insertStmt.setString(1, obj.getStructures()[i]);
							    insertStmt.setString(2, obj.getComponents()[i]);
							    insertStmt.setString(3, obj.getElements()[i]);					    
							    insertStmt.setString(4, obj.getActivities()[i]);
							    insertStmt.setString(5, obj.getScopes()[i]);
							    insertStmt.setString(6, obj.getTarget_dates()[i]);
							    
							    insertStmt.setString(7, obj.getActual_dates().length>0 ?obj.getActual_dates()[i]:"");
							    insertStmt.setString(8, obj.getDesignremarks().length>0 ?obj.getDesignremarks()[i]:"");
							    
							    insertStmt.setString(9, obj.getTaskcodes()[i]);
							    
							    insertStmt.executeUpdate();			            	
				            }
							  
				    }
					else
					{
			            if(getDesignP6ActivitiesData(obj.getTaskcodes()[i])>0)
			            {
	
			            	updateRemarksActualDateQryStmt.setString(1, obj.getTaskcodes()[i]);
			            	updateRemarksActualDateQryStmt.executeUpdate();
			            	
			            }					
					}
				}
	
			}catch(Exception e){ 
				e.printStackTrace();
				throw new Exception(e);
			}
			finally {
				DBConnectionHandler.closeJDBCResoucrs(con, updateStmt, null);
			}	
			return flag;
		}
	
		@Override
		public List<Design> getDesignUpdateStructures(Design obj) throws Exception {
			List<Design> objsList = null;
			try {
				String qry ="select distinct s.structure from p6_activities p  " + 
						"left join structure s on s.structure_id=p.structure_id_fk  " + 
						"left join (select structure,component,element,activity,scope,target_date,actual_date,remarks from designdrawingstatusremarks where 0=0 and (actual_date!='' or remarks!='')) dr " + 
						"on dr.structure=s.structure and dr.component=p.component and component_id=dr.element and p6_activity_name=dr.activity " + 
						"and p.scope=dr.scope and format(finish,'dd-MMM-yy')=dr.target_date " + 
						"where 0=0  and structure_type_fk = 'design' ";
				int arrSize = 0;
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {
					qry = qry + " and p.contract_id_fk = ? ";
					arrSize++;
				}
				Object[] pValues = new Object[arrSize];
				
				int i = 0;
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {
					pValues[i++] = obj.getContract_id_fk();
				}
				objsList = jdbcTemplate.query( qry,pValues, new BeanPropertyRowMapper<Design>(Design.class));	
			}catch(Exception e){ 
			throw new Exception(e);
			}
			return objsList;
		}
	
		
		@Override
		public List<Design> getStructureTypesforDesign(Design obj) throws Exception {
		    try {
		        StringBuilder qry = new StringBuilder(
		              "SELECT DISTINCT s.structure_type_fk AS structure_type_fk "
		            + "FROM structure s "
		            + "INNER JOIN structure_contract_responsible_people cp "
		            + "    ON cp.structure_id_fk = s.structure_id "
		            + "WHERE cp.contract_id_fk IS NOT NULL "
		            + "  AND s.structure_type_fk IS NOT NULL "
		            + "  AND COALESCE(s.status, '') <> 'Inactive' ");

		        List<Object> params = new ArrayList<>();

		        if (obj != null && org.springframework.util.StringUtils.hasText(obj.getProject_id_fk())) {
		            qry.append(" AND s.project_id_fk = ? ");
		            params.add(obj.getProject_id_fk());
		        }
		        if (obj != null && org.springframework.util.StringUtils.hasText(obj.getContract_id_fk())) {
		            qry.append(" AND cp.contract_id_fk = ? ");
		            params.add(obj.getContract_id_fk());
		        }

		        qry.append(" ORDER BY s.structure_type_fk");

		        return jdbcTemplate.query(qry.toString(), params.toArray(),
		                new BeanPropertyRowMapper<Design>(Design.class));

		    } catch (Exception e) {
		        e.printStackTrace();
		        throw new Exception("Error fetching structure types", e);
		    }
		}
	
		@Override
		public List<Design> getStructureTypeListFilter(Design obj) throws Exception {
			List<Design> objsList = null;
			try {
				String qry ="select distinct d.structure_type_fk "
						+ "from design d "  
						+"LEFT OUTER JOIN contract c ON d.contract_id_fk = c.contract_id "
						+"left join contractor c1 on c1.contractor_id=c.contractor_id_fk "
						+ " where d.contract_id_fk is not null and d.contract_id_fk <> '' ";
					
				int arrSize = 0;
				
				if("Contractor".compareTo(obj.getUser_role_code())==0 && !StringUtils.isEmpty(obj.getUser_role_code())) {
					qry = qry + " and contractor_name=? "; 
					arrSize++;
				}
				
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
					qry = qry + " and d.project_id_fk = ? ";
					arrSize++;
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {
					qry = qry + " and d.contract_id_fk = ? ";
					arrSize++;
				}	
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_id_fk())) {
					qry = qry + " and department_id_fk = ? ";
					arrSize++;
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getHod())) {
					qry = qry + " and hod = ?";
					arrSize++;
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStructure_type_fk())) {
					qry = qry + " and structure_type_fk = ? ";
					arrSize++;
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDrawing_type_fk())) {
					qry = qry + " and drawing_type_fk = ? ";
					arrSize++;
				}
				qry = qry + " group by d.structure_type_fk";
				
				Object[] pValues = new Object[arrSize];
				int i = 0;
				
				if("Contractor".compareTo(obj.getUser_role_code())==0 && !StringUtils.isEmpty(obj.getUser_role_code())) {
					pValues[i++] = obj.getUser_name();
				}
				
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
					pValues[i++] = obj.getProject_id_fk();
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {
					pValues[i++] = obj.getContract_id_fk();
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_id_fk())) {
					pValues[i++] = obj.getDepartment_id_fk();
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getHod())) {
					pValues[i++] = obj.getHod();
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStructure_type_fk())) {
					pValues[i++] = obj.getStructure_type_fk();
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDrawing_type_fk())) {
					pValues[i++] = obj.getDrawing_type_fk();
				}
				
				objsList = jdbcTemplate.query( qry,pValues, new BeanPropertyRowMapper<Design>(Design.class));
				
			}catch(Exception e){ 
				throw new Exception(e);
			}
			return objsList;
		}
	
		@Override
		public List<Design> getStructureIdsListFilter(Design obj) throws Exception {
			List<Design> objsList = null;
			try {
				String qry ="select distinct d.structure_id_fk "
						+ "from design d "  
						+"LEFT OUTER JOIN contract c ON d.contract_id_fk = c.contract_id "
						+"left join contractor c1 on c1.contractor_id=c.contractor_id_fk "
						+ " where d.structure_type_fk is not null and d.structure_type_fk <> '' ";
					
				int arrSize = 0;
				
				if("Contractor".compareTo(obj.getUser_role_code())==0 && !StringUtils.isEmpty(obj.getUser_role_code())) {
					qry = qry + " and contractor_name=? "; 
					arrSize++;
				}
				
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
					qry = qry + " and d.project_id_fk = ? ";
					arrSize++;
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {
					qry = qry + " and d.contract_id_fk = ? ";
					arrSize++;
				}	
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_id_fk())) {
					qry = qry + " and department_id_fk = ? ";
					arrSize++;
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getHod())) {
					qry = qry + " and hod = ?";
					arrSize++;
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStructure_type_fk())) {
					qry = qry + " and structure_type_fk = ? ";
					arrSize++;
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDrawing_type_fk())) {
					qry = qry + " and drawing_type_fk = ? ";
					arrSize++;
				}
				qry = qry + " group by d.structure_id_fk";
				
				Object[] pValues = new Object[arrSize];
				int i = 0;
				
				if("Contractor".compareTo(obj.getUser_role_code())==0 && !StringUtils.isEmpty(obj.getUser_role_code())) {
					pValues[i++] = obj.getUser_name();
				}
				
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
					pValues[i++] = obj.getProject_id_fk();
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {
					pValues[i++] = obj.getContract_id_fk();
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_id_fk())) {
					pValues[i++] = obj.getDepartment_id_fk();
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getHod())) {
					pValues[i++] = obj.getHod();
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStructure_type_fk())) {
					pValues[i++] = obj.getStructure_type_fk();
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDrawing_type_fk())) {
					pValues[i++] = obj.getDrawing_type_fk();
				}
				
				objsList = jdbcTemplate.query( qry,pValues, new BeanPropertyRowMapper<Design>(Design.class));
				
			}catch(Exception e){ 
				throw new Exception(e);
			}
			return objsList;
		}
	
		@Override
		public int getTotalDrawingRepositoryRecords(Design obj, String searchParameter) throws Exception {
			int totalRecords = 0;
			try {
				String qry ="select count(*) as total_records from design d "  
						+"LEFT OUTER JOIN contract c ON d.contract_id_fk = c.contract_id "
						+"left join contractor c1 on c1.contractor_id=c.contractor_id_fk "
						+"LEFT OUTER JOIN project p  ON d.project_id_fk  =  p.project_id "
						+ " where design_id is not null";
					
				int arrSize = 0;
				if("Contractor".compareTo(obj.getUser_role_code())==0 && !StringUtils.isEmpty(obj.getUser_role_code())) {
					qry = qry + " and contractor_name=? "; 
					arrSize++;
				}
				
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
					qry = qry + " and d.project_id_fk = ?";
					arrSize++;
				}	
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {
					qry = qry + " and contract_id_fk = ?";
					arrSize++;
				}	
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStructure_type_fk())) {
					qry = qry + " and structure_type_fk = ?";
					arrSize++;
				}
	//			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStructure_id_fk())) {
	//				qry = qry + " and strcuture_id_fk = ?";
	//				arrSize++;
	//			}
				
				if(!StringUtils.isEmpty(searchParameter)) {
					qry = qry + " and (contract_id_fk like ? or c.contract_short_name like ? or d.drawing_title like ? or d.structure_type_fk like ?"
							+ " or drawing_type_fk like ? or d.contractor_drawing_no like ? or d.mrvc_drawing_no like ? or d.division_drawing_no like ? or d.hq_drawing_no like ? or d.design_seq_id like ?)";
					arrSize++;
					arrSize++;
					arrSize++;
					arrSize++;
					arrSize++;
					arrSize++;
					arrSize++;
					arrSize++;
					arrSize++;
					arrSize++;
				}	
				
				//qry = qry + " offset 0 rows  fetch next 1 rows only0";
				Object[] pValues = new Object[arrSize];
				int i = 0;
	
				if("Contractor".compareTo(obj.getUser_role_code())==0 && !StringUtils.isEmpty(obj.getUser_role_code())) {
					pValues[i++] = obj.getUser_name();
				}
				
				
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
					pValues[i++] = obj.getProject_id_fk();
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {
					pValues[i++] = obj.getContract_id_fk();
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStructure_type_fk())) {
					pValues[i++] = obj.getStructure_type_fk();
				}
	//			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStructure_id_fk())) {
	//				pValues[i++] = obj.getStructure_id_fk();
	//			}
	//			
				if(!StringUtils.isEmpty(searchParameter)) {
					pValues[i++] = "%"+searchParameter+"%";
					pValues[i++] = "%"+searchParameter+"%";
					pValues[i++] = "%"+searchParameter+"%";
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
		public List<Design> getDrawingRepositoryDesignsList(Design obj, int startIndex, int offset, String searchParameter)
				throws Exception {
		List<Design> objsList = null;
		try {
			String qry ="select design_id,d.project_id_fk,d.structure_id_fk,c.contract_name,c.contract_short_name,d.contract_id_fk,d.department_id_fk,d.consultant_contract_id_fk,d.proof_consultant_contract_id_fk,d.hod,d.dy_hod," + 
					"d.prepared_by_id_fk,d.structure_type_fk,d.drawing_type_fk,d.contractor_drawing_no,d.mrvc_drawing_no,d.division_drawing_no" + 
					",d.hq_drawing_no,d.drawing_title"
					+",FORMAT(d.gfc_released,'dd-MM-yyyy') AS gfc_released,d.remarks,d.modified_by,FORMAT(d.modified_date,'dd-MM-yyyy') as modified_date,d.design_seq_id,component,(select distinct revision from design_revisions where design_id_fk=d.design_id and [current]='Yes') as revisions,(select distinct drawing_no from design_revisions where design_id_fk=d.design_id and [current]='Yes') as drawing_no,(select distinct upload_file from design_revisions where design_id_fk=d.design_id and [current]='Yes') as upload_file,(select distinct correspondence_letter_no from design_revisions where design_id_fk=d.design_id and [current]='Yes') as correspondence_letter_no,\"3pvc\" as threepvc   "
					+ "from design d "  
					+"LEFT OUTER JOIN contract c ON d.contract_id_fk = c.contract_id "
					+"left join contractor c1 on c1.contractor_id=c.contractor_id_fk "
					+"LEFT OUTER JOIN project p  ON d.project_id_fk  =  p.project_id "
					+ " where design_id is not null";
				
			int arrSize = 0;
			if("Contractor".compareTo(obj.getUser_role_code())==0 && !StringUtils.isEmpty(obj.getUser_role_code())) {
				qry = qry + " and contractor_name=? "; 
				arrSize++;
			}		
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				qry = qry + " and d.project_id_fk = ?";
				arrSize++;
			}	
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {
				qry = qry + " and contract_id_fk = ?";
				arrSize++;
			}	
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_id_fk())) {
				qry = qry + " and department_id_fk = ?";
				arrSize++;
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getHod())) {
				qry = qry + " and hod = ?";
				arrSize++;
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStructure_type_fk())) {
				qry = qry + " and structure_type_fk = ?";
				arrSize++;
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStructure_id_fk())) {
				qry = qry + " and structure_id_fk = ?";
				arrSize++;
			}
			
			if(!StringUtils.isEmpty(searchParameter)) {
				qry = qry + " and (contract_id_fk like ? or c.contract_short_name like ? or d.drawing_title like ? or d.structure_type_fk like ?"
						+ " or drawing_type_fk like ? or d.contractor_drawing_no like ? or d.mrvc_drawing_no like ? or d.division_drawing_no like ? or d.hq_drawing_no like ? or d.design_seq_id like ?)";
				arrSize++;
				arrSize++;
				arrSize++;
				arrSize++;
				arrSize++;
				arrSize++;
				arrSize++;
				arrSize++;
				arrSize++;
				arrSize++;
			}	
			
			if(!StringUtils.isEmpty(startIndex) && !StringUtils.isEmpty(offset)) {
				qry = qry + " ORDER BY design_id ASC offset ? rows  fetch next ? rows only";
				arrSize++;
				arrSize++;
			}	
			
			Object[] pValues = new Object[arrSize];
			int i = 0;
			
			if("Contractor".compareTo(obj.getUser_role_code())==0 && !StringUtils.isEmpty(obj.getUser_role_code())) {
				pValues[i++] = obj.getUser_name();
			}
			
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				pValues[i++] = obj.getProject_id_fk();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {
				pValues[i++] = obj.getContract_id_fk();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_id_fk())) {
				pValues[i++] = obj.getDepartment_id_fk();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getHod())) {
				pValues[i++] = obj.getHod();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStructure_type_fk())) {
				pValues[i++] = obj.getStructure_type_fk();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStructure_id_fk())) {
				pValues[i++] = obj.getStructure_id_fk();
			}
			
			if(!StringUtils.isEmpty(searchParameter)) {
				pValues[i++] = "%"+searchParameter+"%";
				pValues[i++] = "%"+searchParameter+"%";
				pValues[i++] = "%"+searchParameter+"%";
				pValues[i++] = "%"+searchParameter+"%";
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
			
			objsList = jdbcTemplate.query( qry,pValues, new BeanPropertyRowMapper<Design>(Design.class));
			
		}catch(Exception e){ 
			throw new Exception(e);
		}
		return objsList;
		}
		
		
		@Override
		public List<Design> getOfficialsByAuthority(String authority) throws Exception {
		    List<Design> objsList = null;
		    try {
		        String qry = "SELECT designation FROM dwg_authority WHERE design_status_submit_fk = ? AND designation IS NOT NULL AND designation <> ''";
		        objsList = jdbcTemplate.query(qry, new Object[]{authority}, new BeanPropertyRowMapper<Design>(Design.class));
		    } catch(Exception e) {
		        throw new Exception(e);
		    }
		    return objsList;
		}
		
		//-------------------------------------------------------------------------------------------------
		
		@Override
		public List<Design> getDesignsForExport(Design obj) throws Exception {
		    List<Design> objsList = null;
		    try {
		        String qry = "select design_id, design_seq_id, d.project_id_fk, p.project_name, d.contract_id_fk, " +
		                "d.department_id_fk, d.hod, d.dy_hod, d.prepared_by_id_fk, d.consultant_contract_id_fk, " +
		                "d.proof_consultant_contract_id_fk, d.structure_type_fk, d.structure_id_fk, d.component, " +
		                "d.drawing_type_fk, d.approval_authority_fk, d.approving_railway, " +
		                "TO_CHAR(d.required_date,'DD-MM-YYYY') AS required_date, " +
		                "TO_CHAR(d.gfc_released,'DD-MM-YYYY') AS gfc_released, " +
		                "d.drawing_title, d.contractor_drawing_no, d.mrvc_drawing_no, d.division_drawing_no, d.hq_drawing_no, " +
		                "d.remarks, \"3pvc\" as threepvc " +
		                "from design d " +
		                "LEFT OUTER JOIN project p ON d.project_id_fk = p.project_id " +
		                "where design_id is not null ";

		        int arrSize = 0;
		        if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) { qry += " and d.project_id_fk = ?"; arrSize++; }
		        if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) { qry += " and d.contract_id_fk = ANY(string_to_array(?, ','))"; arrSize++; }
		        if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStructure_type_fk())) { qry += " and d.structure_type_fk = ANY(string_to_array(?, ','))"; arrSize++; }
		        if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDrawing_type_fk())) { qry += " and d.drawing_type_fk = ANY(string_to_array(?, ','))"; arrSize++; }
		        if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getSearchStr())) {
		            qry += " and (d.contract_id_fk ilike ? or d.drawing_title ilike ? or d.structure_type_fk ilike ? " +
		                   "or d.drawing_type_fk ilike ? or d.contractor_drawing_no ilike ? or d.mrvc_drawing_no ilike ? " +
		                   "or d.division_drawing_no ilike ? or d.hq_drawing_no ilike ? or d.design_seq_id ilike ?)";
		            arrSize += 9;
		        }
		        qry += " order by design_id asc";

		        Object[] pValues = new Object[arrSize];
		        int i = 0;
		        if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) pValues[i++] = obj.getProject_id_fk();
		        if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) pValues[i++] = obj.getContract_id_fk();
		        if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStructure_type_fk())) pValues[i++] = obj.getStructure_type_fk();
		        if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDrawing_type_fk())) pValues[i++] = obj.getDrawing_type_fk();
		        if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getSearchStr())) {
		            for (int k = 0; k < 9; k++) pValues[i++] = "%" + obj.getSearchStr() + "%";
		        }

		        objsList = jdbcTemplate.query(qry, pValues, new BeanPropertyRowMapper<Design>(Design.class));
		    } catch (Exception e) {
		        throw new Exception(e);
		    }
		    return objsList;
		}

		@Override
		public List<Design> getDesignStatusForExport(Design obj) throws Exception {
		    List<Design> objsList = null;
		    try {
		    	   String qry = "select ds.id, ds.design_id_fk, d.design_seq_id, ds.drawing_no, ds.stage_fk, " +
		                   "ds.submitted_by_authority AS submitted_by_authority_disp, " +
		                   "ds.submitted_by_department AS submitted_by_department_disp, " +
		                   "ds.submitted_by_official AS submitted_by_official_disp, " +
		                   "ds.submitted_to_authority AS submitted_to_authority_disp, " +
		                   "ds.submitted_to_department AS submitted_to_department_disp, " +
		                   "ds.submitted_to_official AS submitted_to_official_disp, " +
		                   "TO_CHAR(ds.submitted_date,'DD-MM-YYYY') AS submitted_date, " +
		                   "ds.submssion_purpose AS submission_purpose, ds.correspondence, ds.remarks, " +
		                   "ds.latest AS latest_disp, ds.upload_file " +
		                   "from design_status ds " +
		                   "LEFT OUTER JOIN design d ON ds.design_id_fk = d.design_id " +
		                   "where ds.id is not null ";

		        int arrSize = 0;
		        if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) { qry += " and d.project_id_fk = ?"; arrSize++; }
		        if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) { qry += " and d.contract_id_fk = ANY(string_to_array(?, ','))"; arrSize++; }
		        if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStructure_type_fk())) { qry += " and d.structure_type_fk = ANY(string_to_array(?, ','))"; arrSize++; }
		        if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDrawing_type_fk())) { qry += " and d.drawing_type_fk = ANY(string_to_array(?, ','))"; arrSize++; }
		        if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getSearchStr())) {
		            qry += " and (d.contract_id_fk ilike ? or d.drawing_title ilike ? or d.structure_type_fk ilike ? " +
		                   "or d.drawing_type_fk ilike ? or d.contractor_drawing_no ilike ? or d.mrvc_drawing_no ilike ? " +
		                   "or d.division_drawing_no ilike ? or d.hq_drawing_no ilike ? or d.design_seq_id ilike ?)";
		            arrSize += 9;
		        }
		        qry += " order by d.design_id asc, ds.id asc";

		        Object[] pValues = new Object[arrSize];
		        int i = 0;
		        if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) pValues[i++] = obj.getProject_id_fk();
		        if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) pValues[i++] = obj.getContract_id_fk();
		        if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStructure_type_fk())) pValues[i++] = obj.getStructure_type_fk();
		        if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDrawing_type_fk())) pValues[i++] = obj.getDrawing_type_fk();
		        if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getSearchStr())) {
		            for (int k = 0; k < 9; k++) pValues[i++] = "%" + obj.getSearchStr() + "%";
		        }

		        objsList = jdbcTemplate.query(qry, pValues, new BeanPropertyRowMapper<Design>(Design.class));
		    } catch (Exception e) {
		        throw new Exception(e);
		    }
		    return objsList;
		}
		
		private String findDesignIdBySeqId(String designSeqId) {
		    try {
		        String qry = "select design_id from design where design_seq_id = ?";
		        return jdbcTemplate.queryForObject(qry, new Object[]{designSeqId}, String.class);
		    } catch (Exception e) {
		        return null;
		    }
		}

		private String convertToSqlDate(String ddMMyyyy) {
		    if (StringUtils.isEmpty(ddMMyyyy)) return null;
		    try {
		        SimpleDateFormat in = new SimpleDateFormat("dd-MM-yyyy");
		        in.setLenient(false);
		        Date d = in.parse(ddMMyyyy.trim());
		        return new SimpleDateFormat("yyyy-MM-dd").format(d);
		    } catch (Exception e) {
		        return null;
		    }
		}
//---------------------------------------------------------------------------------------------------------------------------		

		@Override
		public Map<String, Integer> uploadDesignsFromExcel(MultipartFile file, String userId) throws Exception {
		    int designsInserted = 0;
		    int designsUpdated = 0;
		    int statusRowsInserted = 0;

		    TransactionDefinition def = new DefaultTransactionDefinition();
		    TransactionStatus status = transactionManager.getTransaction(def);

		    try {
		        XSSFWorkbook workbook = new XSSFWorkbook(file.getInputStream());
		        XSSFSheet designSheet = workbook.getSheetAt(0);
		        XSSFSheet statusSheet = workbook.getNumberOfSheets() > 1 ? workbook.getSheetAt(1) : null;
		        DataFormatter formatter = new DataFormatter();
		        NamedParameterJdbcTemplate namedParamJdbcTemplate = new NamedParameterJdbcTemplate(dataSource);

		        // Sl.No -> generated/matched design_id (only populated for template-style rows,
		        // i.e. rows with no seqId yet). Used only to link fresh inserts to their status rows.
		        Map<String, String> designIdBySlNo = new java.util.LinkedHashMap<>();
		        // design_seq_id -> design_id (populated for every row, export or template, once resolved).
		        // Used to link status rows for rows that DO have a seqId (export/update case).
		        Map<String, String> designIdBySeqId = new java.util.LinkedHashMap<>();

		        // ===== Sheet 1: Design =====
		        if (designSheet != null) {
		            Map<String, Integer> h = buildSimpleHeaderMap(designSheet, formatter, 0);
		            boolean hasSlNoCol = h.containsKey("Sl.No");
		            boolean hasSeqIdCol = h.containsKey("SWRPMISDrawingno.");

		            for (int i = 1; i <= designSheet.getLastRowNum(); i++) {
		                XSSFRow row = designSheet.getRow(i);
		                if (row == null) continue;

		                String slNo = hasSlNoCol ? getByHeader(h, formatter, row, "Sl.No") : String.valueOf(i); // fallback: row number
		                String drawingTitle = getByHeader(h, formatter, row, "Drawing Title");
		                if (StringUtils.isEmpty(drawingTitle)) continue;

		                String seqId = hasSeqIdCol ? getByHeader(h, formatter, row, "SWRPMISDrawingno.") : ""; // blank = insert, filled = update

		                String projectCell = getByHeader(h, formatter, row, "Project");
		                String projectId = stripExcelIdPrefix(projectCell); // should strip "P03 - Sidhi..." down to "P03"

		                String contractCell = getByHeader(h, formatter, row, "Contract");
		                String structureTypeName = getByHeader(h, formatter, row, "Structure Type");
		                String structureCell = getByHeader(h, formatter, row, "Structure");

		                Design d = new Design();
		                d.setProject_id_fk(projectId);
		                d.setContract_id_fk(resolveContractId(projectId, contractCell));
		                d.setApproving_railway(getByHeader(h, formatter, row, "Approving Railway"));
		                d.setStructure_type_fk(structureTypeName); // stored as plain text, no FK resolution needed
		                d.setStructure_id_fk(resolveStructureId(projectId, structureTypeName, structureCell));
		                d.setComponent(getByHeader(h, formatter, row, "Component"));
		                d.setPrepared_by_id_fk(getByHeader(h, formatter, row, "Prepared By"));
		                d.setConsultant_contract_id_fk(getByHeader(h, formatter, row, "Consultant"));
		                d.setProof_consultant_contract_id_fk(getByHeader(h, formatter, row, "Proof Consultant"));
		                d.setThreepvc(getByHeader(h, formatter, row, "3PVC"));
		                d.setDrawing_type_fk(getByHeader(h, formatter, row, "Drawing Type"));
		                d.setApproval_authority_fk(getByHeader(h, formatter, row, "Approval Authority"));
		                d.setRequired_date(getDateByHeader(h, formatter, row, "Required Date"));
		                d.setGfc_released(getDateByHeader(h, formatter, row, "GFC Release Date"));
		                d.setDrawing_title(drawingTitle);
		                d.setContractor_drawing_no(getByHeader(h, formatter, row, "Agency Drawing No"));
		                d.setMrvc_drawing_no(getByHeader(h, formatter, row, "SWR Drawing No"));
		                d.setDivision_drawing_no(getByHeader(h, formatter, row, "Divisional Drawing No"));
		                d.setHq_drawing_no(getByHeader(h, formatter, row, "HQ Drawing No"));
		                d.setRemarks(getByHeader(h, formatter, row, "Remarks"));
		             // blank cells -> NULL so FK columns don't get "" 
		                d.setPrepared_by_id_fk(nullIfEmpty(d.getPrepared_by_id_fk()));
		                d.setConsultant_contract_id_fk(nullIfEmpty(d.getConsultant_contract_id_fk()));
		                d.setProof_consultant_contract_id_fk(nullIfEmpty(d.getProof_consultant_contract_id_fk()));
		                d.setStructure_type_fk(nullIfEmpty(d.getStructure_type_fk()));
		                d.setDrawing_type_fk(nullIfEmpty(d.getDrawing_type_fk()));
		                d.setApproval_authority_fk(nullIfEmpty(d.getApproval_authority_fk()));
		                d.setApproving_railway(nullIfEmpty(d.getApproving_railway()));

		                // a new Prepared By name must exist in the lookup table first (FK)
		                if (d.getPrepared_by_id_fk() != null) {
		                    jdbcTemplate.update(
		                        "INSERT INTO design_prepared_by (prepared_by) " +
		                        "SELECT CAST(? AS varchar) WHERE NOT EXISTS " +
		                        "(SELECT 1 FROM design_prepared_by WHERE prepared_by = ?)",
		                        d.getPrepared_by_id_fk(), d.getPrepared_by_id_fk());
		                }

		                String existingDesignId = !StringUtils.isEmpty(seqId) ? findDesignIdBySeqId(seqId) : null;

		                if (existingDesignId != null) {
		                    // ===== UPDATE =====
		                    d.setDesign_id(existingDesignId);
		                    String updQry = "UPDATE design SET contract_id_fk=:contract_id_fk, structure_type_fk=:structure_type_fk, " +
		                    		"structure_id_fk=:structure_id_fk, component=:component, prepared_by_id_fk=:prepared_by_id_fk, consultant_contract_id_fk=:consultant_contract_id_fk, " +
		                            "proof_consultant_contract_id_fk=:proof_consultant_contract_id_fk, \"3pvc\"=:threepvc, " +
		                            "drawing_type_fk=:drawing_type_fk, approval_authority_fk=:approval_authority_fk, " +
		                            "approving_railway=:approving_railway, required_date=CAST(NULLIF(:required_date,'') AS date), " +
		                            "gfc_released=CAST(NULLIF(:gfc_released,'') AS date), drawing_title=:drawing_title, " +
		                            "contractor_drawing_no=:contractor_drawing_no, mrvc_drawing_no=:mrvc_drawing_no, " +
		                            "division_drawing_no=:division_drawing_no, hq_drawing_no=:hq_drawing_no, remarks=:remarks, " +
		                            "modified_date=CURRENT_TIMESTAMP " +
		                            "WHERE design_id = CAST(:design_id AS integer)";
		                    namedParamJdbcTemplate.update(updQry, new BeanPropertySqlParameterSource(d));
		                    designsUpdated++;
		                    designIdBySlNo.put(slNo.trim(), existingDesignId);
		                    designIdBySeqId.put(seqId.trim(), existingDesignId);
		                } else {
		                	 System.out.println("🔍 DEBUG projectCell=[" + projectCell + "] stripped projectId=[" + projectId + "] d.project_id_fk=[" + d.getProject_id_fk() + "]");
		                	    String newSeqId = getAutoGeneratedDesignId(d);
		                    d.setDesign_seq_id(newSeqId);
		                    String insQry = "INSERT INTO design (project_id_fk, contract_id_fk, structure_type_fk, structure_id_fk, component, prepared_by_id_fk, " +
		                            "consultant_contract_id_fk, proof_consultant_contract_id_fk, \"3pvc\", drawing_type_fk, approval_authority_fk, " +
		                            "approving_railway, required_date, gfc_released, drawing_title, contractor_drawing_no, mrvc_drawing_no, " +
		                            "division_drawing_no, hq_drawing_no, remarks, design_seq_id) " +
		                            "VALUES (:project_id_fk, :contract_id_fk, :structure_type_fk, :structure_id_fk, :component, :prepared_by_id_fk, " +
		                            ":consultant_contract_id_fk, :proof_consultant_contract_id_fk, :threepvc, :drawing_type_fk, :approval_authority_fk, " +
		                            ":approving_railway, CAST(NULLIF(:required_date,'') AS date), CAST(NULLIF(:gfc_released,'') AS date), :drawing_title, " +
		                            ":contractor_drawing_no, :mrvc_drawing_no, :division_drawing_no, :hq_drawing_no, :remarks, :design_seq_id)";
		                    KeyHolder keyHolder = new GeneratedKeyHolder();
		                    namedParamJdbcTemplate.update(insQry, new BeanPropertySqlParameterSource(d), keyHolder, new String[]{"design_id"});
		                    String newDesignId = String.valueOf(keyHolder.getKey().intValue());
		                    designsInserted++;
		                    designIdBySlNo.put(slNo.trim(), newDesignId);
		                    designIdBySeqId.put(newSeqId.trim(), newDesignId);
		                  
		                }
		            }
		        }

		        // ===== Sheet 2: Design Status =====
		        if (statusSheet != null && (!designIdBySlNo.isEmpty() || !designIdBySeqId.isEmpty())) {
		            Map<String, Integer> h = buildSimpleHeaderMap(statusSheet, formatter, 0);
		            boolean statusHasSlNoCol = h.containsKey("Sl.No");
		            boolean statusHasSeqIdCol = h.containsKey("Design Sequence Id");

		            String insStatusQry = "INSERT INTO design_status " +
		                    "(design_id_fk, drawing_no, stage_fk, submitted_by_authority, submitted_by_department, submitted_by_official, " +
		                    "submitted_to_authority, submitted_to_department, submitted_to_official, submssion_purpose, correspondence, " +
		                    "submitted_date, remarks, latest, upload_file) " +
		                    "VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)";

		            // Delete existing status rows only for designs actually present in this upload (updates), leave others untouched
		            java.util.Set<String> allTouchedDesignIds = new java.util.LinkedHashSet<>();
		            allTouchedDesignIds.addAll(designIdBySlNo.values());
		            allTouchedDesignIds.addAll(designIdBySeqId.values());
		            for (String designId : allTouchedDesignIds) {
		                jdbcTemplate.update("DELETE FROM design_status WHERE design_id_fk = ?", Integer.parseInt(designId));
		            }

		            for (int i = 1; i <= statusSheet.getLastRowNum(); i++) {
		                XSSFRow row = statusSheet.getRow(i);
		                if (row == null) continue;

		                String drawingNo = getByHeader(h, formatter, row, "Drawing No");
		                if (StringUtils.isEmpty(drawingNo)) continue;

		                String designId = null;
		                if (statusHasSeqIdCol) {
		                    String seqIdKey = getByHeader(h, formatter, row, "Design Sequence Id").trim();
		                    if (!StringUtils.isEmpty(seqIdKey)) designId = designIdBySeqId.get(seqIdKey);
		                }
		                if (designId == null && statusHasSlNoCol) {
		                    String slNoKey = getByHeader(h, formatter, row, "Sl.No").trim();
		                    if (!StringUtils.isEmpty(slNoKey)) designId = designIdBySlNo.get(slNoKey);
		                }
		                if (designId == null) continue; // no matching Design row — skip orphan

		                String submittedByOrgName = getByHeader(h, formatter, row, "Submitted By Authority");
		                String submittedByDeptName = getByHeader(h, formatter, row, "Submitted By Department");
		                String submittedByOfficialName = getByHeader(h, formatter, row, "Submitted By Official");
		                String submittedToOrgName = getByHeader(h, formatter, row, "Submitted To Authority");
		                String submittedToDeptName = getByHeader(h, formatter, row, "Submitted To Department");
		                String submittedToOfficialName = getByHeader(h, formatter, row, "Submitted To Official");

		                java.sql.Date submittedDate = null;
		                String rawDate = getDateByHeader(h, formatter, row, "Submitted Date");
		                if (!StringUtils.isEmpty(rawDate)) submittedDate = java.sql.Date.valueOf(rawDate);

		                jdbcTemplate.update(insStatusQry,
		                        Integer.parseInt(designId),
		                        drawingNo.trim(),
		                        getByHeader(h, formatter, row, "Stage"),
		                        submittedByOrgName, // organisation is stored as plain text already (no FK), no resolution needed
		                        resolveDepartmentCode(submittedByDeptName),
		                        resolveUserId(submittedToOfficialName, submittedToDeptName, submittedToOrgName),
		                        submittedToOrgName,
		                        resolveDepartmentCode(submittedToDeptName),
		                        resolveUserId(submittedToOfficialName, submittedToDeptName, submittedToOrgName),
		                        getByHeader(h, formatter, row, "Purpose of Submission"),
		                        getByHeader(h, formatter, row, "Correspondence"),
		                        submittedDate,
		                        getByHeader(h, formatter, row, "Remarks"),
		                        "Yes".equalsIgnoreCase(getByHeader(h, formatter, row, "Latest")) ? "Yes" : "No",
		                        null // upload_file — not handled via bulk Excel upload
		                );
		                statusRowsInserted++;
		            }
		        }

		        workbook.close();
		        transactionManager.commit(status);
		    } catch (Exception e) {
		        transactionManager.rollback(status);
		        e.printStackTrace();
		        throw new Exception(e);
		    }

		    Map<String, Integer> result = new java.util.HashMap<>();
		    result.put("inserted", designsInserted);
		    result.put("updated", designsUpdated);
		    result.put("statusRows", statusRowsInserted);
		    return result;
		}

		// ==================== NEW helpers — add these alongside the ones you already have ====================

		/** Row 0 header text -> column index, for header-name lookup instead of fixed indices. */
		private Map<String, Integer> buildSimpleHeaderMap(XSSFSheet sheet, DataFormatter formatter, int headerRowIdx) {
		    Map<String, Integer> map = new java.util.HashMap<>();
		    XSSFRow headerRow = sheet.getRow(headerRowIdx);
		    if (headerRow == null) return map;
		    for (int c = 0; c < headerRow.getLastCellNum(); c++) {
		        String header = formatter.formatCellValue(headerRow.getCell(c)).trim();
		        if (!StringUtils.isEmpty(header)) map.put(header, c);
		    }
		    return map;
		}

		private String getByHeader(Map<String, Integer> h, DataFormatter formatter, XSSFRow row, String headerName) {
		    Integer col = h.get(headerName);
		    if (col == null) return "";
		    return formatter.formatCellValue(row.getCell(col)).trim();
		}
		
		private String getDateByHeader(Map<String, Integer> h, DataFormatter formatter, XSSFRow row, String headerName) {
		    Integer col = h.get(headerName);
		    if (col == null) return "";
		    org.apache.poi.ss.usermodel.Cell cell = row.getCell(col);
		    if (cell == null) return "";

		    if (cell.getCellType() == org.apache.poi.ss.usermodel.CellType.NUMERIC && org.apache.poi.ss.usermodel.DateUtil.isCellDateFormatted(cell)) {
		        java.util.Date d = cell.getDateCellValue();
		        if (d == null) return "";
		        return new SimpleDateFormat("yyyy-MM-dd").format(d);
		    }

		    // Not a real date cell — treat as typed text and try known formats.
		    String text = formatter.formatCellValue(cell).trim();
		    if (StringUtils.isEmpty(text)) return "";
		    String[] patterns = {"dd-MM-yyyy", "dd/MM/yyyy", "yyyy-MM-dd", "MM-dd-yyyy", "MM/dd/yyyy"};
		    for (String pattern : patterns) {
		        try {
		            SimpleDateFormat in = new SimpleDateFormat(pattern);
		            in.setLenient(false);
		            java.util.Date d = in.parse(text);
		            return new SimpleDateFormat("yyyy-MM-dd").format(d);
		        } catch (Exception ignore) {}
		    }
		    return "";
		}


		/** Strips " - Name" suffix, leaving just the raw ID (used only for Project, which still shows "id - name"). */
		private String stripExcelIdPrefix(String cellValue) {
		    if (StringUtils.isEmpty(cellValue)) return cellValue;
		    int dashIdx = cellValue.indexOf(" - ");
		    return dashIdx >= 0 ? cellValue.substring(0, dashIdx).trim() : cellValue.trim();
		}

		/** Contract cell may be a raw contract_id (export) or a name (template dropdown) — try ID match first. */
		private String resolveContractId(String projectId, String cellValue) {
		    if (StringUtils.isEmpty(cellValue)) return null;
		    try {
		        String byId = "SELECT contract_id FROM contract WHERE contract_id = ? LIMIT 1";
		        return jdbcTemplate.queryForObject(byId, new Object[]{cellValue}, String.class);
		    } catch (Exception ignore) { /* not an id — fall through to name lookup */ }
		    try {
		        String byName = "SELECT contract_id FROM contract WHERE project_id_fk = ? " +
		                "AND (contract_short_name = ? OR contract_name = ?) LIMIT 1";
		        return jdbcTemplate.queryForObject(byName, new Object[]{projectId, cellValue, cellValue}, String.class);
		    } catch (Exception e) {
		        return null; // no match either way — left null rather than failing the whole row
		    }
		}

		/** Structure cell may be a raw structure_id (export) or a name (template dropdown) — try ID match first. */
		private String resolveStructureId(String projectId, String structureType, String cellValue) {
		    if (StringUtils.isEmpty(cellValue)) return null;
		    // structure_id is an integer column — only attempt the id-lookup when the
		    // cell value is purely numeric, otherwise Postgres throws a type-mismatch
		    // error that aborts the whole transaction (not just this one lookup).
		    if (cellValue.trim().matches("\\d+")) {
		        try {
		            String byId = "SELECT structure_id FROM structure WHERE structure_id = ? LIMIT 1";
		            return jdbcTemplate.queryForObject(byId, new Object[]{Integer.parseInt(cellValue.trim())}, String.class);
		        } catch (Exception ignore) { /* not found by id — fall through to name lookup */ }
		    }
		    try {
		        String byName = "SELECT structure_id FROM structure WHERE project_id_fk = ? " +
		                "AND structure_type_fk = ? AND structure_name = ? LIMIT 1";
		        return jdbcTemplate.queryForObject(byName, new Object[]{projectId, structureType, cellValue}, String.class);
		    } catch (Exception e) {
		        return null;
		    }
		}

		/** Department cell may be a raw department code (export) or a full name (template dropdown). */
		private String resolveDepartmentCode(String cellValue) {
		    if (StringUtils.isEmpty(cellValue)) return null;
		    try {
		        String byId = "SELECT department FROM department WHERE department = ? LIMIT 1";
		        return jdbcTemplate.queryForObject(byId, new Object[]{cellValue}, String.class);
		    } catch (Exception ignore) {}
		    try {
		        String byName = "SELECT department FROM department WHERE department_name = ? LIMIT 1";
		        return jdbcTemplate.queryForObject(byName, new Object[]{cellValue}, String.class);
		    } catch (Exception e) {
		        return null;
		    }
		}

		/** Official cell may be a raw user_id (export) or a user_name (template dropdown). */
		private String resolveUserId(String cellValue, String departmentCellValue, String orgCellValue) {
		    if (StringUtils.isEmpty(cellValue)) return null;
		    try {
		        String byId = "SELECT user_id FROM \"user\" WHERE user_id = ? LIMIT 1";
		        return jdbcTemplate.queryForObject(byId, new Object[]{cellValue}, String.class);
		    } catch (Exception ignore) {}
		    try {
		        String departmentCode = resolveDepartmentCode(departmentCellValue);
		        // same name in several organisations: prefer the one whose organisation's specialisation = the chosen authority
		        String byName = "SELECT u.user_id FROM \"user\" u " +
		                "LEFT JOIN contractor k ON k.contractor_id = u.organization " +
		                "WHERE u.user_name = ? AND u.department_fk = ? " +
		                "ORDER BY CASE WHEN LOWER(TRIM(k.contractor_specilization_fk)) = LOWER(TRIM(?)) THEN 0 ELSE 1 END, u.user_id " +
		                "LIMIT 1";
		        return jdbcTemplate.queryForObject(byName,
		                new Object[]{cellValue, departmentCode, orgCellValue == null ? "" : orgCellValue}, String.class);
		    } catch (Exception e) {
		        return null;
		    }
		}

		public String getSubmitterEmail(String designId) {

		    String sql = """
		        SELECT u.email_id
		        FROM design_status s
		        INNER JOIN "user" u
		            ON u.user_id = s.submitted_by_official
		        WHERE s.design_id_fk = ?
		        LIMIT 1
		        """;

		    return jdbcTemplate.queryForObject(
		        sql,
		        String.class,
		        Long.valueOf(designId)
		    );
		}
		

		// ---------------- Design overview page ----------------
		private static final String DESIGN_OVERVIEW_OTHER = "Other MIsc. Works";

		@Override
		public List<Design> getDesignOverviewStructurewise(Design obj) throws Exception {
			List<Design> objsList = null;
			try {
				if (StringUtils.isEmpty(obj) || StringUtils.isEmpty(obj.getProject_id_fk())) {
					return new ArrayList<Design>();
				}
				String qry = "SELECT d.structure_type_fk, d.drawing_type_fk, "
						+ "COALESCE(s.overall_status, 'Under Review') AS overall_status, COUNT(*) AS total "
						+ "FROM dbo.design_view_new d "
						+ "LEFT JOIN (SELECT DISTINCT design_id, overall_status FROM dbo.vw_design_stage_status WHERE project_id = ?) s "
						+ "ON s.design_id = d.design_id "
						+ "WHERE d.project_id = ? AND LOWER(COALESCE(d.structure_type_fk, '')) <> LOWER(?) "
						+ "GROUP BY d.structure_type_fk, d.drawing_type_fk, COALESCE(s.overall_status, 'Under Review') "
						+ "ORDER BY d.structure_type_fk, d.drawing_type_fk, 3";

				Object[] pValues = new Object[] { obj.getProject_id_fk(), obj.getProject_id_fk(), DESIGN_OVERVIEW_OTHER };
				objsList = jdbcTemplate.query(qry, pValues, new BeanPropertyRowMapper<Design>(Design.class));
			} catch (Exception e) {
				throw new Exception(e);
			}
			return objsList;
		}

		@Override
		public List<Design> getDesignOverviewDetails(Design obj) throws Exception {
			List<Design> objsList = null;
			try {
				if (StringUtils.isEmpty(obj) || StringUtils.isEmpty(obj.getProject_id_fk())) {
					return new ArrayList<Design>();
				}
				String qry = "SELECT cd.contract_short_name, w.structure_type AS structure_type_fk, w.structure AS structure_name, "
						+ "w.component, w.drawing_name AS drawing_title, "
						+ "COALESCE(NULLIF(TRIM(w.current_status), ''), 'Not updated') AS current_status, "
						+ "CASE WHEN w.overall_status = 'Approved' THEN 'Approved' ELSE 'Under Review' END AS overall_status "
						+ "FROM (SELECT DISTINCT design_id, contract_id, structure_type, structure, component, drawing_name, current_status, overall_status "
						+ "FROM dbo.vw_design_stage_status WHERE project_id = ? AND LOWER(COALESCE(structure_type, '')) <> LOWER(?)) w "
						+ "LEFT JOIN dbo.contract_details cd ON cd.contract_id = w.contract_id "
						+ "ORDER BY w.structure_type, w.structure, w.drawing_name";

				Object[] pValues = new Object[] { obj.getProject_id_fk(), DESIGN_OVERVIEW_OTHER };
				objsList = jdbcTemplate.query(qry, pValues, new BeanPropertyRowMapper<Design>(Design.class));
			} catch (Exception e) {
				throw new Exception(e);
			}
			return objsList;
		}
}