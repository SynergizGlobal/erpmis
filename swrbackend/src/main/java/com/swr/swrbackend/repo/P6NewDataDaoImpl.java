package com.swr.swrbackend.repo;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.text.ParseException;
import java.text.SimpleDateFormat;
import java.util.List;

import javax.sql.DataSource;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.BeanPropertyRowMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import org.springframework.util.StringUtils;

import com.swr.swrbackend.DTO.FormHistory;
import com.swr.swrbackend.DTO.P6Data;
import com.swr.swrbackend.common.CommonConstants;
import com.swr.swrbackend.common.DBConnectionHandler;

import com.swr.swrbackend.repo.FormsHistoryDao;

@Repository
public class P6NewDataDaoImpl implements P6NewDataDao {

	@Autowired
	DataSource dataSource;
	
	@Autowired
	JdbcTemplate jdbcTemplate ; 
	
	@Autowired
	FormsHistoryDao formsHistoryDao;

	@Override
	public List<P6Data> getContractsList(P6Data obj) throws Exception {
		List<P6Data> objsList = null;
		try {
			String qry ="SELECT contract_id,contract_name,contract_short_name FROM contract c "
					+ "left join project p on c.project_id_fk = p.project_id where contract_id is not null ";
				;
			int arrSize = 0;
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				qry = qry + "and project_id_fk = ? ";
				arrSize++;
			}
			if(!StringUtils.isEmpty(obj) &&  !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
				qry = qry + "and (hod_user_id_fk = ? or dy_hod_user_id_fk = ? or"
						+ " contract_id in(select contract_id_fk from contract_executive where  executive_user_id_fk = ?) "
						+ " or contract_id in(select contract_id_fk from structure_contract_responsible_people where  responsible_people_id_fk = ?) )";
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
			if(!StringUtils.isEmpty(obj) &&  !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
				
				pValues[i++] = obj.getUser_id();
				pValues[i++] = obj.getUser_id();
				pValues[i++] = obj.getUser_id();
				pValues[i++] = obj.getUser_id();
			
			}
			objsList = jdbcTemplate.query( qry,pValues,new BeanPropertyRowMapper<P6Data>(P6Data.class));	
		}catch(Exception e){ 
			throw new Exception(e.getMessage());
		}
		return objsList;
	}

	@Override
	public List<P6Data> getFobList(P6Data obj) throws Exception {
		List<P6Data> objsList = null;
		try {
		
			String qry ="SELECT fob_id,fob_name FROM fob "
					+ "where fob_id IN (select fob_id_fk from fob_contract_responsible_people where contract_id_fk = ? group by fob_id_fk) ";
			
			objsList = jdbcTemplate.query( qry,new Object[]{obj.getContract_id_fk()}, new BeanPropertyRowMapper<P6Data>(P6Data.class));	
		}catch(Exception e){ 
		throw new Exception(e.getMessage());
		}
		return objsList;
	}
	
	@Override
	public List<P6Data> getContractsListFilter(P6Data obj) throws Exception {
		List<P6Data> objsList = null;
		try {
			String qry ="SELECT contract_id_fk as contract_id,contract_name,contract_short_name FROM p6_data "
					+ "LEFT OUTER JOIN contract ON contract_id_fk = contract_id "
					+ "WHERE (fob_id_fk is null OR fob_id_fk = '') AND contract_id_fk is not null and contract_id_fk <> '' and contract_id not like '%MS%' ";
			int arrSize = 0;
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id())) {
				qry = qry + "and contract_id_fk = ? ";
				arrSize++;
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getFob_id())) {
				qry = qry + "and fob_id_fk = ? ";
				arrSize++;
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getUpload_type())) {
				qry = qry + "and upload_type = ? ";
				arrSize++;
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStatus_fk())) {
				qry = qry + "and soft_delete_status_fk = ? ";
				arrSize++;
			}
			Object[] pValues = new Object[arrSize]; 
			int i = 0;
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id())) {
				pValues[i++] = obj.getContract_id();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getFob_id())) {
				pValues[i++] = obj.getFob_id();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getUpload_type())) {
				pValues[i++] = obj.getUpload_type();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStatus_fk())) {
				pValues[i++] = obj.getStatus_fk();
			}
			qry = qry + "GROUP BY contract_id_fk,contract_name,contract_short_name ";
			objsList = jdbcTemplate.query( qry,pValues,new BeanPropertyRowMapper<P6Data>(P6Data.class));	
		}catch(Exception e){ 
		throw new Exception(e.getMessage());
		}
		return objsList;
	}

	@Override
	public List<P6Data> getFobListFilter(P6Data obj) throws Exception {
		List<P6Data> objsList = null;
		try {
			String qry ="SELECT fob_id_fk as fob_id,fob_name FROM p6_data p "
					+ "LEFT OUTER JOIN fob f ON fob_id_fk = fob_id "
					+ "where (fob_id_fk is null OR fob_id_fk = '') AND fob_id <> '' ";
			
			int arrSize = 0;
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id())) {
				qry = qry + "and p.contract_id_fk = ? ";
				arrSize++;
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getFob_id())) {
				qry = qry + "and fob_id_fk = ? ";
				arrSize++;
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getUpload_type())) {
				qry = qry + "and upload_type = ? ";
				arrSize++;
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStatus_fk())) {
				qry = qry + "and soft_delete_status_fk = ? ";
				arrSize++;
			}
			Object[] pValues = new Object[arrSize]; 
			int i = 0;
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id())) {
				pValues[i++] = obj.getContract_id();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getFob_id())) {
				pValues[i++] = obj.getFob_id();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getUpload_type())) {
				pValues[i++] = obj.getUpload_type();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStatus_fk())) {
				pValues[i++] = obj.getStatus_fk();
			}
			qry = qry + "GROUP BY fob_id_fk, fob_name";
			
			objsList = jdbcTemplate.query( qry,pValues, new BeanPropertyRowMapper<P6Data>(P6Data.class));	
		}catch(Exception e){ 
		throw new Exception(e.getMessage());
		}
		return objsList;
	}

	@Override
	public List<P6Data> getUploadTypesFilter(P6Data obj) throws Exception {
		List<P6Data> objsList = null;
		try {
			String qry ="SELECT upload_type FROM p6_data "
					+ "where (fob_id_fk is null OR fob_id_fk = '') AND upload_type is not null and upload_type <> '' ";
					
					int arrSize = 0;
					if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id())) {
						qry = qry + "and contract_id_fk = ? ";
						arrSize++;
					}
					if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getFob_id())) {
						qry = qry + "and fob_id_fk = ? ";
						arrSize++;
					}
					if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getUpload_type())) {
						qry = qry + "and upload_type = ? ";
						arrSize++;
					}
					if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStatus_fk())) {
						qry = qry + "and soft_delete_status_fk = ? ";
						arrSize++;
					}
					Object[] pValues = new Object[arrSize]; 
					int i = 0;
					if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id())) {
						pValues[i++] = obj.getContract_id();
					}
					if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getFob_id())) {
						pValues[i++] = obj.getFob_id();
					}
					if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getUpload_type())) {
						pValues[i++] = obj.getUpload_type();
					}
					if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStatus_fk())) {
						pValues[i++] = obj.getStatus_fk();
					}
					qry = qry + "GROUP BY upload_type";
			
			objsList = jdbcTemplate.query( qry,pValues,new BeanPropertyRowMapper<P6Data>(P6Data.class));	
		}catch(Exception e){ 
		throw new Exception(e.getMessage());
		}
		return objsList;
	}


	@Override
	public List<P6Data> getStatusListFilter(P6Data obj) throws Exception {
		List<P6Data> objsList = null;
		try {
			String qry ="SELECT soft_delete_status_fk FROM p6_data "
					+ "where (fob_id_fk is null OR fob_id_fk = '') AND soft_delete_status_fk is not null and soft_delete_status_fk <> '' ";
					int arrSize = 0;
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id())) {
				qry = qry + "and contract_id_fk = ? ";
				arrSize++;
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getFob_id())) {
				qry = qry + "and fob_id_fk = ? ";
				arrSize++;
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getUpload_type())) {
				qry = qry + "and upload_type = ? ";
				arrSize++;
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStatus_fk())) {
				qry = qry + "and soft_delete_status_fk = ? ";
				arrSize++;
			}
			Object[] pValues = new Object[arrSize]; 
			int i = 0;
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id())) {
				pValues[i++] = obj.getContract_id();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getFob_id())) {
				pValues[i++] = obj.getFob_id();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getUpload_type())) {
				pValues[i++] = obj.getUpload_type();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStatus_fk())) {
				pValues[i++] = obj.getStatus_fk();
			}
			qry = qry + "GROUP BY soft_delete_status_fk";
			
			objsList = jdbcTemplate.query( qry,pValues,new BeanPropertyRowMapper<P6Data>(P6Data.class));	
		}catch(Exception e){ 
		throw new Exception(e.getMessage());
		}
		return objsList;
	}
	

	@Override
	public String updateP6Activities(List<P6Data> p6dataList,P6Data pobj) throws Exception {
		Connection con = null;
		PreparedStatement stmt = null;
		ResultSet rs = null;
		String count = "";
		int counts = 0;
		String lineNos = null;
		try {
			con = dataSource.getConnection();
			
			con.setAutoCommit(false);
			String updateQry ="update p6_data set soft_delete_status_fk  = ? "
					+ "where contract_id_fk = ?";
			
			if(!StringUtils.isEmpty((pobj.getFob_id_fk()))) {
				updateQry = updateQry + " and fob_id_fk = ?";
			}

			archiveAndReplaceP6Data(con, pobj);
			
			String updateActivitiesQry ="UPDATE p6_activities set "
					+ "status_fk = ?,start = ?,finish = ?,float =  ? ,p6_activity_name = ?";
					if(pobj.getIsRevised().contentEquals("Yes")) {
						updateActivitiesQry = updateActivitiesQry + ",baseline_start = ?,baseline_finish = ? ";

					}
			updateActivitiesQry	= updateActivitiesQry+ ",modified_by_user_id_fk = ?, modified_date = CURRENT_TIMESTAMP where  contract_id_fk = ? and task_code = ? ";
			
			stmt = con.prepareStatement(updateActivitiesQry);
			int p = 1;
			int lineNo = 3;
			for (P6Data obj : p6dataList) {
				p = 1;				

				archiveP6ActivityHistory(con, pobj.getContract_id_fk(), obj.getP6_task_code());
				
				stmt.setString(p++,!StringUtils.isEmpty((obj.getStatus_fk()))?obj.getStatus_fk():null);

				stmt.setString(p++,!StringUtils.isEmpty(obj.getStart())?obj.getStart():null);
				stmt.setString(p++,!StringUtils.isEmpty(obj.getFinish())?obj.getFinish():null);
				stmt.setString(p++,!StringUtils.isEmpty((obj.getP6_float()))?obj.getP6_float():null);	
				stmt.setString(p++,!StringUtils.isEmpty((obj.getP6_activity_name()))?obj.getP6_activity_name():null);
				if(pobj.getIsRevised().contentEquals("Yes")) {
					//stmt.setString(p++,!StringUtils.isEmpty((obj.getP6_activity_name()))?obj.getP6_activity_name():null);
					stmt.setString(p++,!StringUtils.isEmpty(obj.getBaseline_start())?obj.getBaseline_start():null);
					stmt.setString(p++,!StringUtils.isEmpty(obj.getBaseline_finish())?obj.getBaseline_finish():null);
					
				}
				stmt.setString(p++,!StringUtils.isEmpty((pobj.getModified_by_user_id_fk()))?pobj.getModified_by_user_id_fk():null);
				stmt.setString(p++,!StringUtils.isEmpty((pobj.getContract_id_fk()))?pobj.getContract_id_fk():null);
				stmt.setString(p++,!StringUtils.isEmpty((obj.getP6_task_code()))?obj.getP6_task_code():null);
				stmt.addBatch();
				
			} 
			int[] c = stmt.executeBatch();
			String noErr = "",err = "";
			for (int i = 0; i < c.length; i++) {
				if((c[i] > 0)) {
					counts = counts + c[i];
					noErr = Integer.toString(counts);
				}else {
					if(lineNos != null) {
						lineNos = lineNos +", "+ lineNo;
					}else {
						lineNos = lineNo+"";
					}
					if(!lineNos.contains(",")) {
						err = "^ row "+lineNos+ " Not Updated Because Contract or Activity ID Missmatch";
					}else {
						err = "^ rows "+lineNos+ " Not Updated Because Contract or Activity ID Missmatch";
					}
			    }
				lineNo++;
			}
			count = noErr + err;
			con.commit();
			
			FormHistory formHistory = new FormHistory();
			formHistory.setCreated_by_user_id_fk(pobj.getCreated_by_user_id_fk());
			formHistory.setUser(pobj.getDesignation()+" - "+pobj.getUser_name());
			formHistory.setModule_name_fk("Execution &  Monitoring");
			formHistory.setForm_name("P6 Data");
			formHistory.setForm_action_type("Update");
			formHistory.setForm_details("Data date updated and "+ counts + " activities updated");
			formHistory.setContract_id_fk(pobj.getContract_id_fk());
			
			boolean history_flag = formsHistoryDao.saveFormHistory(formHistory);
			
		}catch(Exception e){ 
			e.printStackTrace();
			con.rollback();
			throw new Exception(e);
		}finally {
			DBConnectionHandler.closeJDBCResoucrs(con, stmt, rs);
		}
		return count;
	
	}

	@Override
	public List<P6Data> getActivityDataList(P6Data obj) throws Exception {
		List<P6Data> objsList = null;
		try {
			String qry ="select contract_id_fk, fob_id_fk,upload_type, TO_CHAR(data_date,'DD-MM-YYYY') as data_date, soft_delete_status_fk,"
					+ " p6_file_path, uploaded_by_user_id_fk, TO_CHAR(uploaded_date,'DD-MM-YYYY HH24:MI:SS') as uploaded_date  "
					+ "from p6_data "
					+ "WHERE (fob_id_fk is null OR fob_id_fk = '')  ";
			int arrSize = 0;
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {
				qry = qry + "and contract_id_fk = ? ";
				arrSize++;
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getFob_id_fk())) {
				qry = qry + "and fob_id_fk = ? ";
				arrSize++;
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getUpload_type())) {
				qry = qry + "and upload_type = ? ";
				arrSize++;
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStatus_fk())) {
				qry = qry + "and soft_delete_status_fk = ? ";
				arrSize++;
			}
			qry = qry + " ORDER BY uploaded_date desc ";
			Object[] pValues = new Object[arrSize]; 
			int i = 0;
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {
				pValues[i++] = obj.getContract_id_fk();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getFob_id_fk())) {
				pValues[i++] = obj.getFob_id_fk();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getUpload_type())) {
				pValues[i++] = obj.getUpload_type();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStatus_fk())) {
				pValues[i++] = obj.getStatus_fk();
			}
			
			objsList = jdbcTemplate.query( qry,pValues, new BeanPropertyRowMapper<P6Data>(P6Data.class));	
		}catch(Exception e){ 
			throw new Exception(e.getMessage());
		}finally {
			
		}
		return objsList;
	}


	@Override
	public String uploadP6WBSActivities(List<P6Data> wbsList, List<P6Data> activitiesList, P6Data pobj) throws Exception {
		Connection con = null;
		PreparedStatement stmt = null;
		PreparedStatement stmtUpdate = null;
		ResultSet rs = null;
		String counts = null;
		String rows = null;
		String norows = null;
		int wbsCount = 0;
		int wbsCountUpdate = 0;
		int activitiesCount = 3;
		int rowNo = 3;
		boolean flag = false;
		   int recordsUploaded = 0;
		    int recordsUpdated = 0;
		try {
			con = dataSource.getConnection();
			
			con.setAutoCommit(false);
			String updateQry ="update p6_data set soft_delete_status_fk  = ? "
					+ "where contract_id_fk = ?";
			
			if(!StringUtils.isEmpty((pobj.getFob_id_fk()))) {
				updateQry = updateQry + " and fob_id_fk = ?";
			}
			
			int p = 1;
			archiveAndReplaceP6Data(con, pobj);
			int row =3;

			String wbsQry =
					"INSERT INTO p6_activities (" +
					"task_code, contract_id_fk, structure_id_fk, p6_activity_name, from_structure_id, to_structure_id," +
					"section, line, component, component_id, baseline_start, baseline_finish," +
					"start, finish, float, status_fk, unit, scope," +
					"completed, weightage, component_details, remarks, created_by_user_id_fk, original_duration, created_date)" +
					" VALUES (" +
					"?,?,?,?,?,?,?,?,?,?,?::date,?::date,?::date,?::date," +
					"CAST(? AS numeric),?,?,CAST(? AS numeric),CAST(? AS numeric),CAST(? AS numeric),?,?,?,CAST(? AS integer),CURRENT_TIMESTAMP)";
			
			
			
			String wbsUpdateQry =
					"UPDATE p6_activities SET " +
					"structure_id_fk = ?, " +
					"p6_activity_name = ?, " +
					"from_structure_id = ?, " +
					"to_structure_id = ?, " +
					"section = ?, " +
					"line = ?, " +
					"component = ?, " +
					"component_id = ?, " +
					"baseline_start = ?::date, " +
					"baseline_finish = ?::date, " +
					"start = ?::date, " +
					"finish = ?::date, " +
					"float = CAST(? AS numeric), " +
					"status_fk = ?, " +
					"unit = ?, " +
					"scope = CAST(? AS numeric), " +
					"completed = CAST(? AS numeric), " +
					"weightage = CAST(? AS numeric), " +
					"component_details = ?, " +
					"remarks = ?, " +
					"modified_by_user_id_fk = ?, " +
					"original_duration = CAST(? AS integer), " +
					"modified_date = CURRENT_TIMESTAMP " +
					"WHERE task_code = ? AND contract_id_fk = ?";
			
			
			
			
			stmt = con.prepareStatement(wbsQry);
			stmtUpdate = con.prepareStatement(wbsUpdateQry);

			int loop=0;
			int loop1=0;
			String errorRows = null;
			
			

			for (P6Data obj : activitiesList) {	
						PreparedStatement pstmt = con.prepareStatement("SELECT p6_activity_id as p6_activity_id FROM p6_activities WHERE"
								+ " task_code = ? and contract_id_fk = ?");
						p = 1;
						pstmt.setString(p++,obj.getP6_task_code());
						pstmt.setString(p++,pobj.getContract_id_fk());

						
						
						
						rs = pstmt.executeQuery();	
						
						
						
						String p6_activity_id = null;
						if(rs.next()) {
							p6_activity_id = rs.getString("p6_activity_id");
						}
						DBConnectionHandler.closeJDBCResoucrs(null, pstmt, rs);
						PreparedStatement structureStmt = con.prepareStatement("SELECT structure_id as structure_id_fk FROM structure WHERE project_id_fk=(select project_id_fk from contract where contract_id = '"+pobj.getContract_id_fk()+"') and TRIM(LOWER(structure_type_fk)) = TRIM(LOWER(?)) and TRIM(LOWER(structure)) = TRIM(LOWER(?)) and structure_id in(select structure_id_fk from structure_contract_responsible_people where contract_id_fk='"+pobj.getContract_id_fk()+"') LIMIT 1");
						p = 1;

						structureStmt.setString(p++,obj.getStructure_type_fk() != null ? obj.getStructure_type_fk().trim() : null);
						structureStmt.setString(p++,obj.getStructure() != null ? obj.getStructure().trim() : null);
						

						rs = structureStmt.executeQuery();		
						String val = null;
						if(rs.next()) {
							val = rs.getString("structure_id_fk");
						}
						DBConnectionHandler.closeJDBCResoucrs(null, structureStmt, rs);
						obj.setStructure_id_fk(val);
						String ContractIs_Available = "";
						if(!StringUtils.isEmpty(obj.getStructure_id_fk())) {
							DBConnectionHandler.closeJDBCResoucrs(null, pstmt, rs);
							PreparedStatement contarctStmt = con.prepareStatement(
								    "SELECT contract_id_fk AS contract_id_fk " +
								    "FROM structure_contract_responsible_people " +
								    "WHERE contract_id_fk = ? " +
								    "AND structure_id_fk = ?::INTEGER"
								);
							p = 1;
							contarctStmt.setString(p++,pobj.getContract_id_fk());
							contarctStmt.setString(p++,val);
							rs = contarctStmt.executeQuery();		
							
							if(rs.next()) {
								ContractIs_Available = rs.getString("contract_id_fk");
							}
							DBConnectionHandler.closeJDBCResoucrs(null, contarctStmt, rs);
						}
				
						if(!StringUtils.isEmpty(ContractIs_Available) ) {
							if( StringUtils.isEmpty(p6_activity_id) && p6_activity_id == null) {
								p = 1;

								stmt.setString(p++, !StringUtils.isEmpty(obj.getP6_task_code()) ? obj.getP6_task_code() : null);
								stmt.setString(p++, !StringUtils.isEmpty(pobj.getContract_id_fk()) ? pobj.getContract_id_fk() : null);

								stmt.setInt(p++, Integer.parseInt(obj.getStructure_id_fk()));

								stmt.setString(p++, !StringUtils.isEmpty(obj.getP6_activity_name()) ? obj.getP6_activity_name() : null);
								stmt.setString(p++, !StringUtils.isEmpty(obj.getFrom_structure_id()) ? obj.getFrom_structure_id() : null);
								stmt.setString(p++, !StringUtils.isEmpty(obj.getTo_structure_id()) ? obj.getTo_structure_id() : null);

								stmt.setString(p++, !StringUtils.isEmpty(pobj.getSection()) ? pobj.getSection() : null);
								stmt.setString(p++, !StringUtils.isEmpty(obj.getLine()) ? obj.getLine() : null);
								stmt.setString(p++, !StringUtils.isEmpty(obj.getComponent()) ? obj.getComponent() : null);
								stmt.setString(p++, !StringUtils.isEmpty(obj.getComponent_id()) ? obj.getComponent_id() : null);

								stmt.setDate(p++, !StringUtils.isEmpty(obj.getBaseline_start())
								        ? java.sql.Date.valueOf(obj.getBaseline_start())
								        : null);

								stmt.setDate(p++, !StringUtils.isEmpty(obj.getBaseline_finish())
								        ? java.sql.Date.valueOf(obj.getBaseline_finish())
								        : null);

								stmt.setDate(p++, !StringUtils.isEmpty(obj.getStart())
								        ? java.sql.Date.valueOf(obj.getStart())
								        : null);

								stmt.setDate(p++, !StringUtils.isEmpty(obj.getFinish())
								        ? java.sql.Date.valueOf(obj.getFinish())
								        : null);

								stmt.setBigDecimal(p++, !StringUtils.isEmpty(obj.getP6_float())
								        ? new java.math.BigDecimal(obj.getP6_float())
								        : null);

								stmt.setString(p++, !StringUtils.isEmpty(obj.getStatus_fk()) ? obj.getStatus_fk() : null);

								stmt.setString(p++, !StringUtils.isEmpty(obj.getUnit()) ? obj.getUnit() : null);

								stmt.setBigDecimal(p++, !StringUtils.isEmpty(obj.getScope())
								        ? new java.math.BigDecimal(obj.getScope())
								        : null);

								stmt.setBigDecimal(p++, !StringUtils.isEmpty(obj.getCompleted())
								        ? new java.math.BigDecimal(obj.getCompleted())
								        : null);

								stmt.setBigDecimal(p++, !StringUtils.isEmpty(obj.getWeightage())
								        ? new java.math.BigDecimal(obj.getWeightage())
								        : null);

								stmt.setString(p++, !StringUtils.isEmpty(obj.getComponent_details()) ? obj.getComponent_details() : null);
								stmt.setString(p++, !StringUtils.isEmpty(obj.getRemarks()) ? obj.getRemarks() : null);
								stmt.setString(p++, !StringUtils.isEmpty(pobj.getCreated_by_user_id_fk()) ? pobj.getCreated_by_user_id_fk() : null);

								stmt.setInt(p++, !StringUtils.isEmpty(pobj.getOriginal_duration())
								        ? Integer.parseInt(pobj.getOriginal_duration())
								        : 0);
								try {
								    stmt.executeUpdate();
								    recordsUploaded++;
								} catch (Exception e) {

								    if (errorRows != null) {
								        errorRows = errorRows + ", " + rowNo;
								    } else {
								        errorRows = rowNo + "";
								    }

								}

								loop++;
							}else {
								
								String qry = "DELETE FROM p6_activity_progress WHERE p6_activity_id_fk = ? ";
								PreparedStatement deleteExistingIDStmt = con.prepareStatement(qry);
								deleteExistingIDStmt.setInt(1, Integer.parseInt(p6_activity_id));
								int c = deleteExistingIDStmt.executeUpdate();  
								DBConnectionHandler.closeJDBCResoucrs(null, deleteExistingIDStmt, rs);

								archiveP6ActivityHistory(con, pobj.getContract_id_fk(), obj.getP6_task_code());
								p = 1;

								stmtUpdate.setInt(p++, Integer.parseInt(obj.getStructure_id_fk()));

								stmtUpdate.setString(p++, !StringUtils.isEmpty(obj.getP6_activity_name()) ? obj.getP6_activity_name() : null);
								stmtUpdate.setString(p++, !StringUtils.isEmpty(obj.getFrom_structure_id()) ? obj.getFrom_structure_id() : null);
								stmtUpdate.setString(p++, !StringUtils.isEmpty(obj.getTo_structure_id()) ? obj.getTo_structure_id() : null);

								stmtUpdate.setString(p++, !StringUtils.isEmpty(obj.getSection()) ? obj.getSection() : null);
								stmtUpdate.setString(p++, !StringUtils.isEmpty(obj.getLine()) ? obj.getLine() : null);
								stmtUpdate.setString(p++, !StringUtils.isEmpty(obj.getComponent()) ? obj.getComponent() : null);
								stmtUpdate.setString(p++, !StringUtils.isEmpty(obj.getComponent_id()) ? obj.getComponent_id() : null);

								stmtUpdate.setDate(p++, !StringUtils.isEmpty(obj.getBaseline_start())
								        ? java.sql.Date.valueOf(obj.getBaseline_start())
								        : null);

								stmtUpdate.setDate(p++, !StringUtils.isEmpty(obj.getBaseline_finish())
								        ? java.sql.Date.valueOf(obj.getBaseline_finish())
								        : null);

								stmtUpdate.setDate(p++, !StringUtils.isEmpty(obj.getStart())
								        ? java.sql.Date.valueOf(obj.getStart())
								        : null);

								stmtUpdate.setDate(p++, !StringUtils.isEmpty(obj.getFinish())
								        ? java.sql.Date.valueOf(obj.getFinish())
								        : null);

								stmtUpdate.setBigDecimal(p++, !StringUtils.isEmpty(obj.getP6_float())
								        ? new java.math.BigDecimal(obj.getP6_float())
								        : null);

								stmtUpdate.setString(p++, !StringUtils.isEmpty(obj.getStatus_fk()) ? obj.getStatus_fk() : null);

								stmtUpdate.setString(p++, !StringUtils.isEmpty(obj.getUnit()) ? obj.getUnit() : null);

								stmtUpdate.setBigDecimal(p++, !StringUtils.isEmpty(obj.getScope())
								        ? new java.math.BigDecimal(obj.getScope())
								        : null);

								stmtUpdate.setBigDecimal(p++, !StringUtils.isEmpty(obj.getCompleted())
								        ? new java.math.BigDecimal(obj.getCompleted())
								        : null);

								stmtUpdate.setBigDecimal(p++, !StringUtils.isEmpty(obj.getWeightage())
								        ? new java.math.BigDecimal(obj.getWeightage())
								        : null);

								stmtUpdate.setString(p++, !StringUtils.isEmpty(obj.getComponent_details()) ? obj.getComponent_details() : null);
								stmtUpdate.setString(p++, !StringUtils.isEmpty(obj.getRemarks()) ? obj.getRemarks() : null);
								stmtUpdate.setString(p++, !StringUtils.isEmpty(pobj.getModified_by_user_id_fk()) ? pobj.getModified_by_user_id_fk() : null);

								stmtUpdate.setInt(p++, !StringUtils.isEmpty(pobj.getOriginal_duration())
								        ? Integer.parseInt(pobj.getOriginal_duration())
								        : 0);

								stmtUpdate.setString(p++, !StringUtils.isEmpty(obj.getP6_task_code()) ? obj.getP6_task_code() : null);
								stmtUpdate.setString(p++, !StringUtils.isEmpty(pobj.getContract_id_fk()) ? pobj.getContract_id_fk() : null);
								try {
								    stmtUpdate.executeUpdate();
								    recordsUpdated++;
								} catch (Exception e) {

								    if (errorRows != null) {
								        errorRows = errorRows + ", " + rowNo;
								    } else {
								        errorRows = rowNo + "";
								    }

								    System.out.println("Update Error at row " + rowNo + " : " + e.getMessage());
								} 

								loop1++;
								
							}
							rowNo ++;
						}else {
							if(norows != null) {
								norows = norows +", "+ rowNo;
							}else {
								norows = rowNo+"";
							}
							rowNo ++;
						}
			}

			DBConnectionHandler.closeJDBCResoucrs(null, stmtUpdate, rs);
			counts = recordsUploaded + "," + recordsUpdated;
			rows = +recordsUploaded + " records Added, " +"and" + recordsUpdated+" records Updated.";	

			System.out.println("wbscount:"+ recordsUploaded+"count update:"+recordsUpdated);

			if(!StringUtils.isEmpty(norows)) {
				if(!norows.contains(",")) {
					rows = rows +" row no ( "+ norows+" )  Not Inserted Because Selected Contract & Structure Type & Structure combination is not present in Structure. ";

				}else {
					rows = rows +" row nos ( "+ norows+" )  Not Inserted Because Selected Contract & Structure Type & Structure combination is not present in Structure. ";
			}
			}
			
			if (!StringUtils.isEmpty(errorRows)) {
			    if (!errorRows.contains(",")) {
			        rows = rows + " row no ( " + errorRows + " ) Not Inserted due to invalid values please check. ";
			    } else {
			        rows = rows + " row nos ( " + errorRows + " ) Not Inserted due to invalid values please check. ";
			    }
			}
			con.commit();
			FormHistory formHistory = new FormHistory();
			formHistory.setCreated_by_user_id_fk(pobj.getCreated_by_user_id_fk());
			formHistory.setUser(pobj.getDesignation()+" - "+pobj.getUser_name());
			formHistory.setModule_name_fk("Execution &  Monitoring");
			formHistory.setForm_name("P6 Data");
			formHistory.setForm_action_type("Add");
			formHistory.setForm_details("Data date updated and "+ counts + " WBS, activities added");
			formHistory.setContract_id_fk(pobj.getContract_id_fk());
			
			boolean history_flag = formsHistoryDao.saveFormHistory(formHistory);
		}catch(Exception e){ 
			e.printStackTrace();
			con.rollback();
			throw new Exception(e);
		}finally {
			DBConnectionHandler.closeJDBCResoucrs(con, stmt, rs);
		}
		return rows;
	}


	private java.sql.Date parseToSqlDate(String dateStr) {
		if (StringUtils.isEmpty(dateStr)) {
			return null;
		}
		String trimmed = dateStr.trim();
		String[] patterns = { "dd-MM-yyyy", "yyyy-MM-dd", "dd/MM/yyyy", "MM/dd/yyyy", "yyyy/MM/dd" };
		for (String pattern : patterns) {
			try {
				SimpleDateFormat sdf = new SimpleDateFormat(pattern);
				sdf.setLenient(false);
				java.util.Date parsed = sdf.parse(trimmed);
				return new java.sql.Date(parsed.getTime());
			} catch (ParseException e) {
				// try next pattern
			}
		}
		return null;
	}

	private void archiveAndReplaceP6Data(Connection con, P6Data pobj) throws Exception {
		PreparedStatement selectStmt = null;
		PreparedStatement historyStmt = null;
		PreparedStatement replaceStmt = null;
		ResultSet rsExisting = null;
		try {
			String selectQry = "SELECT p6_data_id, contract_id_fk, fob_id_fk, upload_type, data_date, "
					+ "soft_delete_status_fk, p6_file_path, uploaded_by_user_id_fk, uploaded_date "
					+ "FROM p6_data WHERE contract_id_fk = ? ";
			if (!StringUtils.isEmpty(pobj.getFob_id_fk())) {
				selectQry = selectQry + "and fob_id_fk = ? ";
			} else {
				selectQry = selectQry + "and (fob_id_fk is null OR fob_id_fk = '') ";
			}

			selectStmt = con.prepareStatement(selectQry);
			int sp = 1;
			selectStmt.setString(sp++, pobj.getContract_id_fk());
			if (!StringUtils.isEmpty(pobj.getFob_id_fk())) {
				selectStmt.setString(sp++, pobj.getFob_id_fk());
			}
			rsExisting = selectStmt.executeQuery();

			Long existingId = null;
			if (rsExisting.next()) {
				existingId = rsExisting.getLong("p6_data_id");

				String historyQry = "INSERT INTO p6_data_date_history "
						+ "(p6_data_id_fk, contract_id_fk, fob_id_fk, upload_type, data_date, "
						+ "soft_delete_status_fk, p6_file_path, uploaded_by_user_id_fk, uploaded_date, archived_date) "
						+ "VALUES (?,?,?,?,?,?,?,?,?,CURRENT_TIMESTAMP)";
				historyStmt = con.prepareStatement(historyQry);
				int hp = 1;
				historyStmt.setLong(hp++, existingId);
				historyStmt.setString(hp++, rsExisting.getString("contract_id_fk"));
				historyStmt.setString(hp++, rsExisting.getString("fob_id_fk"));
				historyStmt.setString(hp++, rsExisting.getString("upload_type"));
				java.sql.Date existingDataDate = rsExisting.getDate("data_date");
				if (existingDataDate != null) {
					historyStmt.setDate(hp++, existingDataDate);
				} else {
					historyStmt.setNull(hp++, java.sql.Types.DATE);
				}
				historyStmt.setString(hp++, rsExisting.getString("soft_delete_status_fk"));
				historyStmt.setString(hp++, rsExisting.getString("p6_file_path"));
				historyStmt.setString(hp++, rsExisting.getString("uploaded_by_user_id_fk"));
				historyStmt.setTimestamp(hp++, rsExisting.getTimestamp("uploaded_date"));
				historyStmt.executeUpdate();
			}
			DBConnectionHandler.closeJDBCResoucrs(null, selectStmt, rsExisting);

			java.sql.Date newDataDateSql = parseToSqlDate(pobj.getData_date());

			if (existingId != null) {
				String updateQry = "UPDATE p6_data SET upload_type = ?, data_date = ?, "
						+ "soft_delete_status_fk = ?, p6_file_path = ?, uploaded_by_user_id_fk = ?, "
						+ "uploaded_date = CURRENT_TIMESTAMP WHERE p6_data_id = ?";
				replaceStmt = con.prepareStatement(updateQry);
				int up = 1;
				replaceStmt.setString(up++, !StringUtils.isEmpty(pobj.getUpload_type()) ? pobj.getUpload_type() : null);
				if (newDataDateSql != null) {
					replaceStmt.setDate(up++, newDataDateSql);
				} else {
					replaceStmt.setNull(up++, java.sql.Types.DATE);
				}
				replaceStmt.setString(up++, CommonConstants.ACTIVE);
				replaceStmt.setString(up++, !StringUtils.isEmpty(pobj.getP6_file_path()) ? pobj.getP6_file_path() : null);
				replaceStmt.setString(up++, !StringUtils.isEmpty(pobj.getUploaded_by_user_id_fk()) ? pobj.getUploaded_by_user_id_fk() : null);
				replaceStmt.setLong(up++, existingId);
				replaceStmt.executeUpdate();
			} else {
				String insertQry = "INSERT INTO p6_data (contract_id_fk, fob_id_fk, upload_type, data_date, "
						+ "soft_delete_status_fk, p6_file_path, uploaded_by_user_id_fk, uploaded_date) "
						+ "VALUES (?,?,?,?,?,?,?,CURRENT_TIMESTAMP)";
				replaceStmt = con.prepareStatement(insertQry);
				int ip = 1;
				replaceStmt.setString(ip++, !StringUtils.isEmpty(pobj.getContract_id_fk()) ? pobj.getContract_id_fk() : null);
				replaceStmt.setString(ip++, !StringUtils.isEmpty(pobj.getFob_id_fk()) ? pobj.getFob_id_fk() : null);
				replaceStmt.setString(ip++, !StringUtils.isEmpty(pobj.getUpload_type()) ? pobj.getUpload_type() : null);
				if (newDataDateSql != null) {
					replaceStmt.setDate(ip++, newDataDateSql);
				} else {
					replaceStmt.setNull(ip++, java.sql.Types.DATE);
				}
				replaceStmt.setString(ip++, CommonConstants.ACTIVE);
				replaceStmt.setString(ip++, !StringUtils.isEmpty(pobj.getP6_file_path()) ? pobj.getP6_file_path() : null);
				replaceStmt.setString(ip++, !StringUtils.isEmpty(pobj.getUploaded_by_user_id_fk()) ? pobj.getUploaded_by_user_id_fk() : null);
				replaceStmt.executeUpdate();
			}
		} finally {
			DBConnectionHandler.closeJDBCResoucrs(null, selectStmt, rsExisting);
			DBConnectionHandler.closeJDBCResoucrs(null, historyStmt, null);
			DBConnectionHandler.closeJDBCResoucrs(null, replaceStmt, null);
		}
	}


	private void archiveP6ActivityHistory(Connection con, String contractIdFk, String taskCode) throws Exception {

	    PreparedStatement selectStmt = null;
	    PreparedStatement historyStmt = null;
	    ResultSet rsExisting = null;

	    try {

	        if (StringUtils.isEmpty(contractIdFk) || StringUtils.isEmpty(taskCode)) {
	            return;
	        }

	        String selectQry =
	                "SELECT p6_activity_id, task_code, contract_id_fk, structure_id_fk, p6_activity_name, " +
	                "from_structure_id, to_structure_id, section, line, component, component_id, " +
	                "baseline_start, baseline_finish, start, finish, float, status_fk, unit, scope, " +
	                "completed, weightage, component_details, remarks, created_by_user_id_fk, " +
	                "modified_by_user_id_fk, original_duration, created_date, modified_date " +
	                "FROM p6_activities " +
	                "WHERE contract_id_fk = ? AND task_code = ?";

	        selectStmt = con.prepareStatement(selectQry);
	        selectStmt.setString(1, contractIdFk);
	        selectStmt.setString(2, taskCode);

	        rsExisting = selectStmt.executeQuery();

	        if (rsExisting.next()) {

	            String historyQry =
	                    "INSERT INTO p6_activities_history " +
	                    "(p6_activity_id_fk, task_code, contract_id_fk, structure_id_fk, p6_activity_name, " +
	                    "from_structure_id, to_structure_id, section, line, component, component_id, " +
	                    "baseline_start, baseline_finish, start, finish, float, status_fk, unit, scope, " +
	                    "completed, weightage, component_details, remarks, created_by_user_id_fk, " +
	                    "modified_by_user_id_fk, original_duration, created_date, modified_date, archived_date) " +
	                    "VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,CURRENT_TIMESTAMP)";

	            historyStmt = con.prepareStatement(historyQry);

	            int hp = 1;

	            historyStmt.setLong(hp++, rsExisting.getLong("p6_activity_id"));
	            historyStmt.setString(hp++, rsExisting.getString("task_code"));
	            historyStmt.setString(hp++, rsExisting.getString("contract_id_fk"));
	            historyStmt.setString(hp++, rsExisting.getString("structure_id_fk"));
	            historyStmt.setString(hp++, rsExisting.getString("p6_activity_name"));
	            historyStmt.setString(hp++, rsExisting.getString("from_structure_id"));
	            historyStmt.setString(hp++, rsExisting.getString("to_structure_id"));
	            historyStmt.setString(hp++, rsExisting.getString("section"));
	            historyStmt.setString(hp++, rsExisting.getString("line"));
	            historyStmt.setString(hp++, rsExisting.getString("component"));
	            historyStmt.setString(hp++, rsExisting.getString("component_id"));
	            historyStmt.setString(hp++, rsExisting.getString("baseline_start"));
	            historyStmt.setString(hp++, rsExisting.getString("baseline_finish"));
	            historyStmt.setString(hp++, rsExisting.getString("start"));
	            historyStmt.setString(hp++, rsExisting.getString("finish"));
	            historyStmt.setString(hp++, rsExisting.getString("float"));
	            historyStmt.setString(hp++, rsExisting.getString("status_fk"));
	            historyStmt.setString(hp++, rsExisting.getString("unit"));
	            historyStmt.setBigDecimal(hp++, rsExisting.getBigDecimal("scope"));
	            historyStmt.setBigDecimal(hp++, rsExisting.getBigDecimal("completed"));
	            historyStmt.setBigDecimal(hp++, rsExisting.getBigDecimal("weightage"));
	            historyStmt.setString(hp++, rsExisting.getString("component_details"));
	            historyStmt.setString(hp++, rsExisting.getString("remarks"));
	            historyStmt.setString(hp++, rsExisting.getString("created_by_user_id_fk"));
	            historyStmt.setString(hp++, rsExisting.getString("modified_by_user_id_fk"));
	            historyStmt.setString(hp++, rsExisting.getString("original_duration"));
	            historyStmt.setTimestamp(hp++, rsExisting.getTimestamp("created_date"));
	            historyStmt.setTimestamp(hp++, rsExisting.getTimestamp("modified_date"));

	            historyStmt.executeUpdate();
	        }

	    } finally {
	        DBConnectionHandler.closeJDBCResoucrs(null, selectStmt, rsExisting);
	        DBConnectionHandler.closeJDBCResoucrs(null, historyStmt, null);
	    }
	}

	private boolean getP6_wbs_name(String newstr) {
		P6Data dObj = null;
		String laId = null;
		try {
			
			String qry ="SELECT p6_wbs_code as p6_wbs_code FROM p6_wbs WHERE p6_wbs_code = ? " ;
			dObj = (P6Data)jdbcTemplate.queryForObject(qry, new Object[] {newstr}, new BeanPropertyRowMapper<P6Data>(P6Data.class));
			laId = dObj.getP6_wbs_code();
			if(!StringUtils.isEmpty(laId)) {
				return true;
			}else {
				return false;	
			}
		}
		catch(Exception e){ 
				laId = null;
				return false;
		}
	}

	@Override
	public List<P6Data> getWorksList(P6Data obj) throws Exception {
		List<P6Data> objsList = null;
		try {
			String qry ="SELECT c.work_id_fk,work_id,work_name,work_short_name FROM contract c  "
					+ "left join work  on c.work_id_fk = work_id  where work_id is not null ";
			
			int arrSize = 0;
			if(!StringUtils.isEmpty(obj) &&  !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
				qry = qry + "and (hod_user_id_fk = ? or dy_hod_user_id_fk = ? or"
						+ " contract_id in(select contract_id_fk from contract_executive where  executive_user_id_fk = ?) "
						+ " or contract_id in(select contract_id_fk from structure_contract_responsible_people where  responsible_people_id_fk = ?) ) ";
				arrSize++;
				arrSize++;
				arrSize++;
				arrSize++;
			}
			qry = qry +"group by c.work_id_fk,work_id,work_name,work_short_name ";
			Object[] pValues = new Object[arrSize]; 
			int i = 0;
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getWork_id_fk())) {
				pValues[i++] = obj.getWork_id_fk();
			}
			if(!StringUtils.isEmpty(obj) &&  !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
				
				pValues[i++] = obj.getUser_id();
				pValues[i++] = obj.getUser_id();
				pValues[i++] = obj.getUser_id();
				pValues[i++] = obj.getUser_id();
			
			}
			
			objsList = jdbcTemplate.query( qry,pValues, new BeanPropertyRowMapper<P6Data>(P6Data.class));	
		}catch(Exception e){ 
		throw new Exception(e.getMessage());
		}
		return objsList;
	}

	@Override
	public List<P6Data> getProjectsList(P6Data obj) throws Exception {
		List<P6Data> objsList = null;
		try {
			String qry = "select distinct project_id as project_id_fk,project_name,plan_head_number,remarks from project";
			objsList = jdbcTemplate.query( qry, new BeanPropertyRowMapper<P6Data>(P6Data.class));
		}catch(Exception e){ 
			throw new Exception(e);
		}
		return objsList;
	}

	
}
