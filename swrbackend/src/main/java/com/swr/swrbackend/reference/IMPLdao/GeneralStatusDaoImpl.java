package com.swr.swrbackend.reference.IMPLdao;

import java.util.List;

import javax.sql.DataSource;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.BeanPropertyRowMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.namedparam.BeanPropertySqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;


import com.swr.swrbackend.reference.Idao.GeneralStatusDao;
import com.swr.swrbackend.reference.model.Safety;
import com.swr.swrbackend.reference.model.TrainingType;

@Repository
public class GeneralStatusDaoImpl implements GeneralStatusDao {

	@Autowired
	DataSource dataSource;
	
	@Autowired
	JdbcTemplate jdbcTemplate ;

	@Override
	public List<Safety> getGeneralStatusList() throws Exception {
		List<Safety> objsList = null;
		try {
			String qry ="select general_status,contract_status from general_status ";
			objsList = jdbcTemplate.query( qry, new BeanPropertyRowMapper<Safety>(Safety.class));	
		}catch(Exception e){ 
		throw new Exception(e);
		}
		return objsList;
	}

	@Override
	public boolean addGeneralStatus(Safety obj) throws Exception {
		boolean flag = false;
		try {
			NamedParameterJdbcTemplate namedParamJdbcTemplate = new NamedParameterJdbcTemplate(dataSource);
			String insertQry = "INSERT INTO general_status"
					+ "( general_status,contract_status) VALUES (:general_status, :contract_status)";
			
			BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(obj);		 
			int count = namedParamJdbcTemplate.update(insertQry, paramSource);			
			if(count > 0) {
				flag = true;
			}
		}catch(Exception e){ 
			e.printStackTrace();
			throw new Exception(e);
		}
		return flag;
	}

	@Override
	public TrainingType getGeneralStatusDetails(TrainingType obj) throws Exception {
		List<TrainingType> objsList = null;
		List<TrainingType> objsList1 = null;
		TrainingType sObj =null;
		try {
			String qry ="select general_status,contract_status from general_status ";
			
			objsList = jdbcTemplate.query( qry, new BeanPropertyRowMapper<TrainingType>(TrainingType.class));		
			obj.setdList1(objsList);
			
			List<TrainingType> tablesList = getTablesList(obj);
			obj.setTablesList(tablesList);
			if(tablesList.size() > 0) {
				List<TrainingType> list = getDataDetails( obj);
				obj.setdList(list);
				String qry1 = "";
				int i = 1;
				for (TrainingType bObj : obj.getdList()) {
					
					qry1 +=
						    "SELECT " + bObj.getColumn_name() + " AS general_status, " +
						    "COUNT(" + bObj.getColumn_name() + ") AS count, " +
						    "'" + bObj.getTable_name() + "' AS tName " +
						    "FROM " + bObj.getTable_name() +
						    " WHERE " + bObj.getColumn_name() + " IS NOT NULL " +
						    "GROUP BY " + bObj.getColumn_name();					if( list.size() >  i) {
						qry1 = qry1 + " UNION ";
						i++;
					}
				}
				objsList1 = jdbcTemplate.query( qry1, new BeanPropertyRowMapper<TrainingType>(TrainingType.class));
				obj.setdList(objsList1);
				obj.setCountList(objsList1);
				if(objsList1.size() > 0) {
					Object[] pValues  = new Object[objsList1.size()];
					  String qry2 = "select general_status from general_status where general_status NOT IN (?";
	
						int j =0, p=1;
						for (TrainingType aObj : obj.getdList()) {
							pValues[j++] = aObj.getGeneral_status();
							if( objsList1.size() >  p) {
								qry2 = qry2 + ",?";
								p++;
							}
						}
						qry2 = qry2 + ")";
						objsList1 = jdbcTemplate.query( qry2,pValues, new BeanPropertyRowMapper<TrainingType>(TrainingType.class));
						obj.setdList(objsList1);
						
				}else {
					 obj.setdList(objsList);
				}
			}else {
				obj.setdList(objsList);
			}
		}catch(Exception e){ 
			e.printStackTrace();
			throw new Exception(e);
		}
		return obj;
	}
	
	private List<TrainingType> getTablesList(TrainingType obj) throws Exception {
		List<TrainingType> tablesList = null;
		try {
			String qry =
				    "SELECT " +
				    "tc.table_name AS table_name, " +
				    "kcu.column_name AS column_name, " +
				    "ccu.table_name AS referenced_table_name, " +
				    "ccu.column_name AS referenced_column_name " +
				    "FROM information_schema.table_constraints tc " +
				    "JOIN information_schema.key_column_usage kcu " +
				    "ON tc.constraint_name = kcu.constraint_name " +
				    "AND tc.table_schema = kcu.table_schema " +
				    "JOIN information_schema.constraint_column_usage ccu " +
				    "ON tc.constraint_name = ccu.constraint_name " +
				    "AND tc.table_schema = ccu.table_schema " +
				    "WHERE tc.constraint_type='FOREIGN KEY' " +
				    "AND ccu.table_name='general_status'";
			
			tablesList = jdbcTemplate.query( qry, new BeanPropertyRowMapper<TrainingType>(TrainingType.class));		
		}catch(Exception e){ 
			e.printStackTrace();
			throw new Exception(e);
		}
		return tablesList;
	}


	private List<TrainingType> getDataDetails(TrainingType obj) throws Exception {
		List<TrainingType> list = null;
		try {
			String qry =
				    "SELECT " +
				    "tc.table_name AS table_name, " +
				    "kcu.column_name AS column_name, " +
				    "ccu.table_name AS referenced_table_name, " +
				    "ccu.column_name AS referenced_column_name " +
				    "FROM information_schema.table_constraints tc " +
				    "JOIN information_schema.key_column_usage kcu " +
				    "ON tc.constraint_name = kcu.constraint_name " +
				    "AND tc.table_schema = kcu.table_schema " +
				    "JOIN information_schema.constraint_column_usage ccu " +
				    "ON tc.constraint_name = ccu.constraint_name " +
				    "AND tc.table_schema = ccu.table_schema " +
				    "WHERE tc.constraint_type='FOREIGN KEY' " +
				    "AND ccu.table_name='general_status'";
			
			 list = jdbcTemplate.query( qry, new BeanPropertyRowMapper<TrainingType>(TrainingType.class));		
		}catch(Exception e){ 
			e.printStackTrace();
			throw new Exception(e);
		}
		return list;
	}

	@Override
	public boolean updateGeneralStatus(TrainingType obj) throws Exception {
		boolean flag = false;
		int count = 0;
		try {
			NamedParameterJdbcTemplate namedParamJdbcTemplate = new NamedParameterJdbcTemplate(dataSource);
			List<TrainingType> tablesList = getTablesList(obj);
			List<TrainingType> list = getDataDetails(obj);
			obj.setdList(list);

//			String disableQry = "Alter Table general_status NOCHECK Constraint All ";
			BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(obj);		 
//			namedParamJdbcTemplate.update(disableQry, paramSource);	
//			
//			String  updatereferenceTableQry = "UPDATE general_status SET general_status= :value_new,contract_status = :contract_status_new WHERE general_status= :value_old " ;
//			paramSource = new BeanPropertySqlParameterSource(obj);		 
//			count = namedParamJdbcTemplate.update(updatereferenceTableQry, paramSource);	
//			
			for (TrainingType bObj : obj.getdList()) {

			    String tableName = bObj.getTable_name();

			    if ("user".equalsIgnoreCase(tableName)) {
			        tableName = "\"user\"";
			    }

			    String updateTableQry =
			        "UPDATE " + tableName +
			        " SET " + bObj.getColumn_name() +
			        " = :value_new " +
			        "WHERE " + bObj.getColumn_name() +
			        " = :value_old";

			    namedParamJdbcTemplate.update(
			        updateTableQry,
			        new BeanPropertySqlParameterSource(obj)
			    );
			}

			String updateReferenceQry =
			    "UPDATE general_status " +
			    "SET general_status = :value_new, " +
			    "contract_status = :contract_status_new " +
			    "WHERE general_status = :value_old";

			count = namedParamJdbcTemplate.update(
			    updateReferenceQry,
			    new BeanPropertySqlParameterSource(obj)
			);
//			String  enableQry =	"Alter Table general_status CHECK Constraint All";
			paramSource = new BeanPropertySqlParameterSource(obj);	
//			namedParamJdbcTemplate.update(enableQry, paramSource);
			if(count > 0) {
				flag = true;
			}
		}catch(Exception e){ 
			e.printStackTrace();
			throw new Exception(e);
		}
		return flag;
	}

	@Override
	public boolean deleteGeneralStatus(TrainingType obj) throws Exception {
		boolean flag = false;
		int count = 0;
		try {
			NamedParameterJdbcTemplate namedParamJdbcTemplate = new NamedParameterJdbcTemplate(dataSource);

			String deleteQry ="DELETE from general_status WHERE general_status= :general_status; ";
			BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(obj);		 
			 count = namedParamJdbcTemplate.update(deleteQry, paramSource);
			if(count > 0) {
				flag = true;
			}
		}catch(Exception e){ 
		throw new Exception(e);
		}
		return flag;
	}

}
