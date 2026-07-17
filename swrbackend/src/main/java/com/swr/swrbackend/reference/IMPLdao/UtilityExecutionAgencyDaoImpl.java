package com.swr.swrbackend.reference.IMPLdao;


import java.util.List;

import javax.sql.DataSource;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.BeanPropertyRowMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.namedparam.BeanPropertySqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

import com.swr.swrbackend.reference.Idao.UtilityExecutionAgencyDao;
import com.swr.swrbackend.reference.model.Safety;


@Repository
public class UtilityExecutionAgencyDaoImpl implements UtilityExecutionAgencyDao{

	@Autowired
	DataSource dataSource;
	
	@Autowired
	JdbcTemplate jdbcTemplate ;

	@Override
	public boolean addUtilityExecutionAgency(Safety obj) throws Exception {
		boolean flag = false;
		try {
			NamedParameterJdbcTemplate namedParamJdbcTemplate = new NamedParameterJdbcTemplate(dataSource);
			String insertQry = "INSERT INTO utility_execution_agency"
					+ "( execution_agency) VALUES (:execution_agency)";
			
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
	
	private List<Safety> getTablesList(Safety obj) throws Exception {
		List<Safety> tablesList = null;
		try {
			 String qry =
		                "SELECT " +
		                " tc.table_name, " +
		                " kcu.column_name, " +
		                " ccu.table_name AS referenced_table_name, " +
		                " ccu.column_name AS referenced_column_name " +
		                "FROM information_schema.table_constraints tc " +
		                "JOIN information_schema.key_column_usage kcu " +
		                " ON tc.constraint_name = kcu.constraint_name " +
		                "JOIN information_schema.constraint_column_usage ccu " +
		                " ON ccu.constraint_name = tc.constraint_name " +
		                "WHERE tc.constraint_type='FOREIGN KEY' " +
		                "AND ccu.table_name='utility_execution_agency' " +
		                "ORDER BY tc.table_name";
			
			tablesList = jdbcTemplate.query( qry, new BeanPropertyRowMapper<Safety>(Safety.class));		
		}catch(Exception e){ 
			e.printStackTrace();
			throw new Exception(e);
		}
		return tablesList;
	}


	private List<Safety> getDataDetails(Safety obj) throws Exception {
		List<Safety> list = null;
		try {
			String qry =
	                "SELECT " +
	                " tc.table_name, " +
	                " kcu.column_name, " +
	                " ccu.table_name AS referenced_table_name, " +
	                " ccu.column_name AS referenced_column_name " +
	                "FROM information_schema.table_constraints tc " +
	                "JOIN information_schema.key_column_usage kcu " +
	                " ON tc.constraint_name = kcu.constraint_name " +
	                "JOIN information_schema.constraint_column_usage ccu " +
	                " ON ccu.constraint_name = tc.constraint_name " +
	                "WHERE tc.constraint_type='FOREIGN KEY' " +
	                "AND ccu.table_name='utility_execution_agency' " +
	                "ORDER BY tc.table_name";
			
			 list = jdbcTemplate.query( qry, new BeanPropertyRowMapper<Safety>(Safety.class));		
		}catch(Exception e){ 
			e.printStackTrace();
			throw new Exception(e);
		}
		return list;
	}



	@Override
	public boolean updateUtilityExecutionAgency(Safety obj) throws Exception {
		boolean flag = false;
		int count = 0;
		try {
			NamedParameterJdbcTemplate namedParamJdbcTemplate = new NamedParameterJdbcTemplate(dataSource);
			List<Safety> tablesList = getTablesList(obj);
			List<Safety> list = getDataDetails(obj);
			obj.setDList(list);

//			String disableQry = "Alter Table utility_execution_agency NOCHECK Constraint All ";
			BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(obj);		 
//			namedParamJdbcTemplate.update(disableQry, paramSource);	
			
			String  updatereferenceTableQry = "UPDATE utility_execution_agency SET execution_agency= :value_new WHERE execution_agency= :value_old " ;
			paramSource = new BeanPropertySqlParameterSource(obj);		 
			count = namedParamJdbcTemplate.update(updatereferenceTableQry, paramSource);	
			
			for (Safety bObj : obj.getDList()) {
				
				String updateTableQry = "UPDATE "+bObj.getTable_name()+" SET "+bObj.getColumn_name()+" =:value_new WHERE "+bObj.getColumn_name()+"= :value_old " ;
				
				 paramSource = new BeanPropertySqlParameterSource(obj);		 
				 namedParamJdbcTemplate.update(updateTableQry, paramSource);	
			}
//			String  enableQry =	"Alter Table utility_execution_agency CHECK Constraint All";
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
	public boolean deleteUtilityExecutionAgency(Safety obj) throws Exception {
		boolean flag = false;
		int count = 0;
		try {
			NamedParameterJdbcTemplate namedParamJdbcTemplate = new NamedParameterJdbcTemplate(dataSource);

			String deleteQry ="DELETE from utility_execution_agency WHERE execution_agency= :execution_agency; ";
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

	@Override
	public Safety getUtilityExecutionAgencysList(Safety obj) throws Exception {
		List<Safety> objsList = null;
		List<Safety> objsList1 = null;
		Safety sObj =null;
		try {
			String qry ="select execution_agency from utility_execution_agency ";
			
			objsList = jdbcTemplate.query( qry, new BeanPropertyRowMapper<Safety>(Safety.class));		
			obj.setDList1(objsList);
			
			List<Safety> tablesList = getTablesList(obj);
			obj.setTablesList(tablesList);
			if(tablesList.size() > 0) {
				List<Safety> list = getDataDetails( obj);
				obj.setDList(list);
				String qry1 = "";
				int i = 1;

				for (Safety bObj : obj.getDList()) {

				    qry1 +=
				            "SELECT " + bObj.getColumn_name() +
				            " AS execution_agency, " +
				            "COUNT(" + bObj.getColumn_name() + ") AS count, " +
				            "'" + bObj.getTable_name() + "' AS tName " +
				            "FROM " + bObj.getTable_name() +
				            " WHERE " + bObj.getColumn_name() + " IS NOT NULL " +
				            "GROUP BY " + bObj.getColumn_name();

				    if (list.size() > i) {
				        qry1 += " UNION ";
				        i++;
				    }
				}				
				objsList1 = jdbcTemplate.query( qry1, new BeanPropertyRowMapper<Safety>(Safety.class));
				obj.setDList(objsList1);
				obj.setCountList(objsList1);
				if (objsList1.size() > 0) {

				    Object[] pValues = new Object[objsList1.size()];

				    String qry2 =
				            "SELECT execution_agency " +
				            "FROM utility_execution_agency " +
				            "WHERE execution_agency NOT IN (?";

				    int j = 0;
				    int p = 1;

				    for (Safety aObj : obj.getDList()) {

				        pValues[j++] = aObj.getExecution_agency();

				        if (objsList1.size() > p) {
				            qry2 += ",?";
				            p++;
				        }
				    }

				    qry2 += ")";

				    objsList1 = jdbcTemplate.query(
				            qry2,
				            pValues,
				            new BeanPropertyRowMapper<>(Safety.class));

				    obj.setDList(objsList1);

				} else {

				    obj.setDList(objsList);
				}
			}else {
				obj.setDList(objsList);
			}
		}catch(Exception e){ 
			e.printStackTrace();
			throw new Exception(e);
		}
		return obj;
	}

	@Override
	public List<Safety> getUtilityExecutionAgencysList() throws Exception {
		List<Safety> objsList = null;
		try {
			String qry ="select execution_agency from utility_execution_agency ";
			objsList = jdbcTemplate.query( qry, new BeanPropertyRowMapper<Safety>(Safety.class));	
		}catch(Exception e){ 
		throw new Exception(e);
		}
		return objsList;
	}	


}

