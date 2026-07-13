package com.swr.swrbackend.reference.IMPLdao;

import java.util.List;

import java.util.regex.Matcher;
import java.util.regex.Pattern;

import javax.sql.DataSource;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.BeanPropertyRowMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.namedparam.BeanPropertySqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

import com.swr.swrbackend.reference.Idao.BackgroundTypeDao;
import com.swr.swrbackend.reference.model.TrainingType;

@Repository
public class BackgroundTypeDaoImpl implements BackgroundTypeDao{
	@Autowired
	DataSource dataSource;
	
	@Autowired
	JdbcTemplate jdbcTemplate ;

	@Override
	public List<TrainingType> getBackgroundTypesList() throws Exception {
		List<TrainingType> objsList = null;
		try {
			String qry ="select bg_type from bg_type ";
			objsList = jdbcTemplate.query( qry, new BeanPropertyRowMapper<TrainingType>(TrainingType.class));	
			
		}catch(Exception e){ 
		throw new Exception(e);
		}
		return objsList;
	}
	

	@Override
	public TrainingType getBankGuaranteeDetails(TrainingType obj) throws Exception {
		List<TrainingType> objsList = null;
		List<TrainingType> objsList1 = null;
		TrainingType sObj =null;
		try {
			String qry ="select bg_type from bg_type ";
			
			objsList = jdbcTemplate.query( qry, new BeanPropertyRowMapper<TrainingType>(TrainingType.class));		
			obj.setBankGaurenteeList1(objsList);
			
			List<TrainingType> tablesList = getTablesList(obj);
			
			obj.setTablesList(tablesList);
			if(tablesList.size() > 0) {
				List<TrainingType> list = getDataDetails( obj);
				obj.setBankGaurenteeList(list);
				String qry1 = "";
				int i = 1;
				for (TrainingType bObj : obj.getBankGaurenteeList()) {
					
					qry1 = qry1 +"select "+bObj.getColumn_name()+" as bg_type_fk,count("+bObj.getColumn_name()+") as count,'"+bObj.getTable_name()+"' as tName from "+bObj.getTable_name()+" where "+bObj.getColumn_name()+" <> '' group by "+bObj.getColumn_name()+"  ";
					if( list.size() >  i) {
						qry1 = qry1 + " UNION ";
						i++;
					}
				}
				objsList1 = jdbcTemplate.query( qry1, new BeanPropertyRowMapper<TrainingType>(TrainingType.class));
				obj.setBankGaurenteeList(objsList1);
				obj.setCountList(objsList1);
				if(objsList1.size() > 0) {
					String qry2 = "select bg_type from bg_type where bg_type NOT IN (?";
		
					Object[] pValues = new Object[objsList1.size()];
					int j =0, p=1;
					for (TrainingType aObj : obj.getBankGaurenteeList()) {
						pValues[j++] = aObj.getBg_type_fk();
						if( objsList1.size() >  p) {
							qry2 = qry2 + ",?";
							p++;
						}
					}
					qry2 = qry2 + ")";
					objsList1 = jdbcTemplate.query( qry2,pValues, new BeanPropertyRowMapper<TrainingType>(TrainingType.class));
					obj.setBankGaurenteeList(objsList1);
				}else {
					 obj.setdList(objsList);
				}
			}else {
				obj.setdList(objsList);
			}
		}catch(Exception e){ 
		throw new Exception(e);
		}
		return obj;
	}

	@Override
	public boolean addBackgroundType(TrainingType obj) throws Exception {
		boolean flag = false;
		try {
			NamedParameterJdbcTemplate namedParamJdbcTemplate = new NamedParameterJdbcTemplate(dataSource);
			String insertQry = "INSERT INTO bg_type"
					+ "( bg_type) VALUES (:bg_type)";
			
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

//	@Override
//	public boolean updateBackgroundType(TrainingType obj) throws Exception {
//		boolean flag = false;
//		int count = 0;
//		try {
//			NamedParameterJdbcTemplate namedParamJdbcTemplate = new NamedParameterJdbcTemplate(dataSource);
//			List<TrainingType> tablesList = getTablesList(obj);
//			List<TrainingType> list = getDataDetails(obj);
//			obj.setBankGaurenteeList(list);
//
//			String disableQry = "Alter Table bg_type NOCHECK Constraint All ";
//			BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(obj);		 
//			namedParamJdbcTemplate.update(disableQry, paramSource);	
//			
//			String  updatereferenceTableQry = "UPDATE bg_type SET bg_type= :bg_type_new WHERE bg_type= :bg_type_old " ;
//			paramSource = new BeanPropertySqlParameterSource(obj);		 
//			count = namedParamJdbcTemplate.update(updatereferenceTableQry, paramSource);	
//			
//			for (TrainingType bObj : obj.getBankGaurenteeList()) {
//				
//				String updateTableQry = "UPDATE "+bObj.getTable_name()+" SET "+bObj.getColumn_name()+" =:bg_type_new WHERE "+bObj.getColumn_name()+"= :bg_type_old " ;
//				
//				 paramSource = new BeanPropertySqlParameterSource(obj);		 
//				 namedParamJdbcTemplate.update(updateTableQry, paramSource);	
//			}
//			String  enableQry =	"Alter Table bg_type CHECK Constraint All";
//			paramSource = new BeanPropertySqlParameterSource(obj);	
//			namedParamJdbcTemplate.update(enableQry, paramSource);
//			if(count > 0) {
//				flag = true;
//			}
//		}catch(Exception e){ 
//			e.printStackTrace();
//			throw new Exception(e);
//		}
//		return flag;
//	}

	
	@Override
	public boolean updateBackgroundType(TrainingType obj) throws Exception {

	    boolean flag = false;
	    int count = 0;

	    try {

	        NamedParameterJdbcTemplate namedParamJdbcTemplate =
	                new NamedParameterJdbcTemplate(dataSource);

	        // Get all tables that reference bg_type
	        List<TrainingType> list = getDataDetails(obj);
	        obj.setBankGaurenteeList(list);

	        BeanPropertySqlParameterSource paramSource =
	                new BeanPropertySqlParameterSource(obj);

	        // Update master table
	        String updateReferenceQry =
	                "UPDATE bg_type " +
	                "SET bg_type = :bg_type_new " +
	                "WHERE bg_type = :bg_type_old";

	        count = namedParamJdbcTemplate.update(updateReferenceQry, paramSource);

	        // Update child tables
	        for (TrainingType bObj : obj.getBankGaurenteeList()) {

	            String updateTableQry =
	                    "UPDATE " + bObj.getTable_name() +
	                    " SET " + bObj.getColumn_name() +
	                    " = :bg_type_new " +
	                    " WHERE " + bObj.getColumn_name() +
	                    " = :bg_type_old";

	            namedParamJdbcTemplate.update(updateTableQry, paramSource);
	        }

	        if (count > 0) {
	            flag = true;
	        }

	    } catch (Exception e) {
	        e.printStackTrace();
	        throw new Exception(e);
	    }

	    return flag;
	}

	private List<TrainingType> getTablesList(TrainingType obj) throws Exception {
		List<TrainingType> tablesList = null;
		try {
			String qry =
		            "SELECT tc.table_name AS tName, " +
		            "kcu.column_name AS column_name, " +
		            "ccu.table_name AS referenced_table_name, " +
		            "ccu.column_name AS referenced_column_name " +
		            "FROM information_schema.table_constraints tc " +
		            "JOIN information_schema.key_column_usage kcu " +
		            "ON tc.constraint_name = kcu.constraint_name " +
		            "JOIN information_schema.constraint_column_usage ccu " +
		            "ON tc.constraint_name = ccu.constraint_name " +
		            "WHERE tc.constraint_type='FOREIGN KEY' " +
		            "AND ccu.table_name='bg_type'";
			
			tablesList = jdbcTemplate.query( qry, new BeanPropertyRowMapper<TrainingType>(TrainingType.class));	
			for(TrainingType tName : tablesList) {
				 String name = tName.gettName();
				 name = name.replaceAll("[_]", " ");  
				 String regex = "\\b(.)(.*?)\\b";
				 Pattern pattern = Pattern.compile(regex);
				 Matcher matcher = pattern.matcher(name);

				 StringBuffer sb = new StringBuffer();
				 while (matcher.find()) {
				     matcher.appendReplacement(sb, matcher.group(1).toUpperCase() + matcher.group(2));
				 }
				 matcher.appendTail(sb);

				 String captilizedName = sb.toString();
				 tName.setCaptiliszedTableName(captilizedName);
			}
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
			            "SELECT tc.table_name AS table_name, " +
			            "kcu.column_name AS column_name, " +
			            "ccu.table_name AS referenced_table_name, " +
			            "ccu.column_name AS referenced_column_name " +
			            "FROM information_schema.table_constraints tc " +
			            "JOIN information_schema.key_column_usage kcu " +
			            "ON tc.constraint_name = kcu.constraint_name " +
			            "JOIN information_schema.constraint_column_usage ccu " +
			            "ON tc.constraint_name = ccu.constraint_name " +
			            "WHERE tc.constraint_type='FOREIGN KEY' " +
			            "AND ccu.table_name='bg_type'";

			 list = jdbcTemplate.query( qry, new BeanPropertyRowMapper<TrainingType>(TrainingType.class));		
		}catch(Exception e){ 
			e.printStackTrace();
			throw new Exception(e);
		}
		return list;
	}


	@Override
	public boolean deleteBankGuaranteeType(TrainingType obj) throws Exception {
		boolean flag = false;
		int count = 0;
		try {
			NamedParameterJdbcTemplate namedParamJdbcTemplate = new NamedParameterJdbcTemplate(dataSource);

			String deleteQry ="DELETE FROM bg_type WHERE bg_type= :bg_type; ";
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




