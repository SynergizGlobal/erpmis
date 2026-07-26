package com.swr.swrbackend.reference.IMPLdao;

import java.util.List;

import javax.sql.DataSource;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.BeanPropertyRowMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.namedparam.BeanPropertySqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

import com.swr.swrbackend.reference.Idao.UtilityCategoryDao;
import com.swr.swrbackend.reference.model.Safety;

@Repository
public class UtilityCategoryDaoImpl implements UtilityCategoryDao{

	@Autowired
	DataSource dataSource;
	
	@Autowired
	JdbcTemplate jdbcTemplate ;

	@Override
	public boolean addUtilityCategory(Safety obj) throws Exception {
		boolean flag = false;
		try {
			NamedParameterJdbcTemplate namedParamJdbcTemplate = new NamedParameterJdbcTemplate(dataSource);
			// PostgreSQL: plain named-parameter INSERT, no MSSQL-specific syntax - unchanged
			String insertQry = "INSERT INTO utility_category"
					+ "( utility_category) VALUES (:utility_category)";
			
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
			  // PostgreSQL: information_schema.table_constraints / key_column_usage / constraint_column_usage
			  // are ANSI-standard views present with the same names in Postgres - unchanged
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
			            " ON tc.constraint_name = ccu.constraint_name " +
			            "WHERE tc.constraint_type='FOREIGN KEY' " +
			            "AND ccu.table_name='utility_category' " +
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
			  // PostgreSQL: same ANSI information_schema views as above - unchanged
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
			            " ON tc.constraint_name = ccu.constraint_name " +
			            "WHERE tc.constraint_type='FOREIGN KEY' " +
			            "AND ccu.table_name='utility_category' " +
			            "ORDER BY tc.table_name";
			
			 list = jdbcTemplate.query( qry, new BeanPropertyRowMapper<Safety>(Safety.class));		
		}catch(Exception e){ 
			e.printStackTrace();
			throw new Exception(e);
		}
		return list;
	}



	@Override
	public boolean updateUtilityCategory(Safety obj) throws Exception {
		boolean flag = false;
		int count = 0;
		try {
			NamedParameterJdbcTemplate namedParamJdbcTemplate = new NamedParameterJdbcTemplate(dataSource);
			List<Safety> tablesList = getTablesList(obj);
			List<Safety> list = getDataDetails(obj);
			obj.setDList(list);

//			String disableQry = "Alter Table utility_category NOCHECK Constraint All ";
			BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(obj);		 
//			namedParamJdbcTemplate.update(disableQry, paramSource);	
			
			String  updatereferenceTableQry = "UPDATE utility_category SET utility_category= :value_new WHERE utility_category= :value_old " ;
			paramSource = new BeanPropertySqlParameterSource(obj);		 
			count = namedParamJdbcTemplate.update(updatereferenceTableQry, paramSource);	
			
			for (Safety bObj : obj.getDList()) {
				
				String updateTableQry = "UPDATE "+bObj.getTable_name()+" SET "+bObj.getColumn_name()+" =:value_new WHERE "+bObj.getColumn_name()+"= :value_old " ;
				
				 paramSource = new BeanPropertySqlParameterSource(obj);		 
				 namedParamJdbcTemplate.update(updateTableQry, paramSource);	
			}
//			String  enableQry =	"Alter Table utility_category CHECK Constraint All";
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
	public boolean deleteUtilityCategory(Safety obj) throws Exception {
		boolean flag = false;
		int count = 0;
		try {
			NamedParameterJdbcTemplate namedParamJdbcTemplate = new NamedParameterJdbcTemplate(dataSource);

			String deleteQry ="DELETE from utility_category WHERE utility_category= :utility_category; ";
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
	public Safety getUtilityCategorysList(Safety obj) throws Exception {
		List<Safety> objsList = null;
		List<Safety> objsList1 = null;
		Safety sObj =null;
		try {
			String qry ="select utility_category from utility_category ";
			
			objsList = jdbcTemplate.query( qry, new BeanPropertyRowMapper<Safety>(Safety.class));		
			obj.setDList1(objsList);
			
			List<Safety> tablesList = getTablesList(obj);
			obj.setTablesList(tablesList);
			if (!tablesList.isEmpty()) {

			    List<Safety> list = getDataDetails(obj);
			    obj.setDList(list);

			    StringBuilder qry1 = new StringBuilder();

			    for (int i = 0; i < list.size(); i++) {

			        Safety bObj = list.get(i);

			        qry1.append("SELECT ")
			            .append(bObj.getColumn_name())
			            .append(" AS utility_category, ")
			            .append("COUNT(")
			            .append(bObj.getColumn_name())
			            .append(") AS count, '")
			            .append(bObj.getTable_name())
			            .append("' AS tName ")
			            .append("FROM ")
			            .append(bObj.getTable_name())
			            .append(" WHERE ")
			            .append(bObj.getColumn_name())
			            .append(" IS NOT NULL ")
			            .append(" GROUP BY ")
			            .append(bObj.getColumn_name());

			        if (i < list.size() - 1) {
			            qry1.append(" UNION ALL ");
			        }
			    }

			    objsList1 = jdbcTemplate.query(
			            qry1.toString(),
			            new BeanPropertyRowMapper<>(Safety.class));

			    obj.setCountList(objsList1);

			    if (!objsList1.isEmpty()) {

			        List<String> usedCategories = objsList1.stream()
			                .map(Safety::getUtility_category)
			                .toList();

			        String inSql = String.join(",", java.util.Collections.nCopies(usedCategories.size(), "?"));

			        String qry2 =
			                "SELECT utility_category " +
			                "FROM utility_category " +
			                "WHERE utility_category NOT IN (" + inSql + ")";

			        objsList1 = jdbcTemplate.query(
			                qry2,
			                usedCategories.toArray(),
			                new BeanPropertyRowMapper<>(Safety.class));

			        obj.setDList(objsList1);

			    } else {

			        obj.setDList(objsList);
			    }

			} else {

			    obj.setDList(objsList);
			}
		}catch(Exception e){ 
			e.printStackTrace();
			throw new Exception(e);
		}
		return obj;
	}

	@Override
	public List<Safety> getUtilityCategorysList() throws Exception {
		List<Safety> objsList = null;
		try {
			String qry ="select utility_category from utility_category ";
			objsList = jdbcTemplate.query( qry, new BeanPropertyRowMapper<Safety>(Safety.class));	
		}catch(Exception e){ 
		throw new Exception(e);
		}
		return objsList;
	}	


}
