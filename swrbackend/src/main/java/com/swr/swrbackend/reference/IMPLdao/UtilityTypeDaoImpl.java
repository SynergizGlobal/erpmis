package com.swr.swrbackend.reference.IMPLdao;

import java.util.List;


import javax.sql.DataSource;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.BeanPropertyRowMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.namedparam.BeanPropertySqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

import com.swr.swrbackend.reference.Idao.UtilityTypeDao;
import com.swr.swrbackend.reference.model.Safety;
@Repository
public class UtilityTypeDaoImpl implements UtilityTypeDao{

	@Autowired
	DataSource dataSource;
	
	@Autowired
	JdbcTemplate jdbcTemplate ;

	@Override
	public boolean addUtilityType(Safety obj) throws Exception {
		boolean flag = false;
		try {
			NamedParameterJdbcTemplate namedParamJdbcTemplate = new NamedParameterJdbcTemplate(dataSource);
			String insertQry = "INSERT INTO utility_type"
					+ "( utility_type) VALUES (:utility_type)";
			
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
			 String qry ="SELECT " +
		                "tc.table_name AS tName, " +
		                "kcu.column_name AS column_name, " +
		                "tc.constraint_name, " +
		                "ccu.table_name AS referenced_table_name, " +
		                "ccu.column_name AS referenced_column_name " +
		                "FROM information_schema.table_constraints tc " +
		                "JOIN information_schema.key_column_usage kcu " +
		                "ON tc.constraint_name = kcu.constraint_name " +
		                "AND tc.table_schema = kcu.table_schema " +
		                "JOIN information_schema.constraint_column_usage ccu " +
		                "ON ccu.constraint_name = tc.constraint_name " +
		                "AND ccu.table_schema = tc.table_schema " +
		                "WHERE tc.constraint_type = 'FOREIGN KEY' " +
		                "AND ccu.table_name = 'utility_type' " +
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
		                "tc.table_name AS table_name, " +
		                "kcu.column_name AS column_name, " +
		                "tc.constraint_name, " +
		                "ccu.table_name AS referenced_table_name, " +
		                "ccu.column_name AS referenced_column_name " +
		                "FROM information_schema.table_constraints tc " +
		                "JOIN information_schema.key_column_usage kcu " +
		                "ON tc.constraint_name = kcu.constraint_name " +
		                "AND tc.table_schema = kcu.table_schema " +
		                "JOIN information_schema.constraint_column_usage ccu " +
		                "ON ccu.constraint_name = tc.constraint_name " +
		                "AND ccu.table_schema = tc.table_schema " +
		                "WHERE tc.constraint_type = 'FOREIGN KEY' " +
		                "AND ccu.table_name = 'utility_type' " +
		                "ORDER BY tc.table_name";
			
			 list = jdbcTemplate.query( qry, new BeanPropertyRowMapper<Safety>(Safety.class));		
		}catch(Exception e){ 
			e.printStackTrace();
			throw new Exception(e);
		}
		return list;
	}



	@Override
	public boolean updateUtilityType(Safety obj) throws Exception {
		boolean flag = false;
		int count = 0;
		try {
			NamedParameterJdbcTemplate namedParamJdbcTemplate = new NamedParameterJdbcTemplate(dataSource);
			List<Safety> tablesList = getTablesList(obj);
			List<Safety> list = getDataDetails(obj);
			obj.setDList(list);

//			String disableQry = "Alter Table utility_type NOCHECK Constraint All ";
			BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(obj);		 
//			namedParamJdbcTemplate.update(disableQry, paramSource);	
			
			String  updatereferenceTableQry = "UPDATE utility_type SET utility_type= :value_new WHERE utility_type= :value_old " ;
			paramSource = new BeanPropertySqlParameterSource(obj);		 
			count = namedParamJdbcTemplate.update(updatereferenceTableQry, paramSource);	
			
			for (Safety bObj : obj.getDList()) {
				
				String updateTableQry = "UPDATE "+bObj.getTable_name()+" SET "+bObj.getColumn_name()+" =:value_new WHERE "+bObj.getColumn_name()+"= :value_old " ;
				
				 paramSource = new BeanPropertySqlParameterSource(obj);		 
				 namedParamJdbcTemplate.update(updateTableQry, paramSource);	
			}
//			String  enableQry =	"Alter Table utility_type CHECK Constraint All";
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
	public boolean deleteUtilityType(Safety obj) throws Exception {
		boolean flag = false;
		int count = 0;
		try {
			NamedParameterJdbcTemplate namedParamJdbcTemplate = new NamedParameterJdbcTemplate(dataSource);

			String deleteQry ="DELETE from utility_type WHERE utility_type= :utility_type; ";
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
	public Safety getUtilityTypesList(Safety obj) throws Exception {

	    try {

	        String qry = "SELECT utility_type FROM utility_type";

	        List<Safety> masterList = jdbcTemplate.query(
	                qry,
	                new BeanPropertyRowMapper<>(Safety.class));

	        obj.setDList1(masterList);

	        List<Safety> tablesList = getTablesList(obj);
	        obj.setTablesList(tablesList);

	        if (!tablesList.isEmpty()) {

	            List<Safety> refTables = getDataDetails(obj);
	            obj.setDList(refTables);

	            StringBuilder qry1 = new StringBuilder();

	            for (int i = 0; i < refTables.size(); i++) {

	                Safety bObj = refTables.get(i);

	                qry1.append(
	                        "SELECT ")
	                    .append(bObj.getColumn_name())
	                    .append(" AS utility_type, COUNT(")
	                    .append(bObj.getColumn_name())
	                    .append(") AS count, '")
	                    .append(bObj.getTable_name())
	                    .append("' AS tName FROM ")
	                    .append(bObj.getTable_name())
	                    .append(" WHERE ")
	                    .append(bObj.getColumn_name())
	                    .append(" IS NOT NULL GROUP BY ")
	                    .append(bObj.getColumn_name());

	                if (i < refTables.size() - 1) {
	                    qry1.append(" UNION ALL ");
	                }
	            }

	            List<Safety> countList = jdbcTemplate.query(
	                    qry1.toString(),
	                    new BeanPropertyRowMapper<>(Safety.class));

	            obj.setCountList(countList);

	            if (!countList.isEmpty()) {

	                StringBuilder qry2 = new StringBuilder(
	                        "SELECT utility_type FROM utility_type WHERE utility_type NOT IN (");

	                for (int i = 0; i < countList.size(); i++) {
	                    qry2.append(":id").append(i);
	                    if (i < countList.size() - 1) {
	                        qry2.append(",");
	                    }
	                }

	                qry2.append(")");

	                NamedParameterJdbcTemplate namedJdbc =
	                        new NamedParameterJdbcTemplate(dataSource);

	                java.util.Map<String, Object> params =
	                        new java.util.HashMap<>();

	                for (int i = 0; i < countList.size(); i++) {
	                    params.put("id" + i,
	                            countList.get(i).getUtility_type());
	                }

	                List<Safety> unusedList = namedJdbc.query(
	                        qry2.toString(),
	                        params,
	                        new BeanPropertyRowMapper<>(Safety.class));

	                obj.setDList(unusedList);

	            } else {
	                obj.setDList(masterList);
	            }

	        } else {
	            obj.setDList(masterList);
	        }

	    } catch (Exception e) {
	        e.printStackTrace();
	        throw new Exception(e);
	    }

	    return obj;
	}

	@Override
	public List<Safety> getUtilityTypesList() throws Exception {
		List<Safety> objsList = null;
		try {
			String qry ="select utility_type from utility_type ";
			objsList = jdbcTemplate.query( qry, new BeanPropertyRowMapper<Safety>(Safety.class));	
		}catch(Exception e){ 
		throw new Exception(e);
		}
		return objsList;
	}	


}

