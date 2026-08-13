package com.swr.swrbackend.reference.IMPLdao;

import java.util.List;
import java.util.regex.Pattern;

import javax.sql.DataSource;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.BeanPropertyRowMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.namedparam.BeanPropertySqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

import com.swr.swrbackend.reference.Idao.LAFileTypeDao;
import com.swr.swrbackend.reference.model.TrainingType;

@Repository
public class LAFileTypeDaoImpl implements LAFileTypeDao{

	@Autowired
	DataSource dataSource;
	
	@Autowired
	JdbcTemplate jdbcTemplate ;

	@Override
	public TrainingType getLAFileTypeDetails(TrainingType obj) throws Exception {
		List<TrainingType> objsList = null;
		List<TrainingType> objsList1 = null;
		TrainingType sObj =null;
		try {
			String qry ="select la_file_type from la_file_type ";
			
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
					
					qry1 = qry1
						    + "SELECT " + bObj.getColumn_name() + " AS la_file_type, "
						    + "COUNT(" + bObj.getColumn_name() + ") AS count, "
						    + "'" + bObj.getTable_name() + "' AS tName "
						    + "FROM " + bObj.getTable_name()
						    + " WHERE " + bObj.getColumn_name() + " IS NOT NULL "
						    + "GROUP BY " + bObj.getColumn_name();					if( list.size() >  i) {
						qry1 = qry1 + " UNION ";
						i++;
					}
				}
				objsList1 = jdbcTemplate.query( qry1, new BeanPropertyRowMapper<TrainingType>(TrainingType.class));
				obj.setdList(objsList1);
				obj.setCountList(objsList1);
				if(objsList1.size() > 0) {
					Object[] pValues  = new Object[objsList1.size()];
					  String qry2 = "select la_file_type from la_file_type where la_file_type NOT IN (?";
	
						int j =0, p=1;
						for (TrainingType aObj : obj.getdList()) {
							pValues[j++] = aObj.getLa_file_type();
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

	@Override
	public boolean addLAFileType(TrainingType obj) throws Exception {
	    boolean flag = false;
	    try {
	        NamedParameterJdbcTemplate namedParamJdbcTemplate =
	                new NamedParameterJdbcTemplate(dataSource);

	        // Case-insensitive duplicate check
	        String checkQry =
	                "SELECT COUNT(*) FROM la_file_type " +
	                "WHERE LOWER(TRIM(la_file_type)) = LOWER(TRIM(:la_file_type))";

	        BeanPropertySqlParameterSource paramSource =
	                new BeanPropertySqlParameterSource(obj);

	        Integer exists = namedParamJdbcTemplate.queryForObject(
	                checkQry,
	                paramSource,
	                Integer.class
	        );

	        if (exists != null && exists > 0) {
	            throw new Exception("File Type already exists");
	        }

	        String insertQry =
	                "INSERT INTO la_file_type (la_file_type) VALUES (:la_file_type)";

	        int count = namedParamJdbcTemplate.update(insertQry, paramSource);

	        if (count > 0) {
	            flag = true;
	        }

	    } catch (Exception e) {
	        e.printStackTrace();
	        throw new Exception(e.getMessage());
	    }

	    return flag;
	}

	@Override
	public boolean updateLAFileType(TrainingType obj) throws Exception {
		boolean flag = false;
		int count = 0;
		try {
			NamedParameterJdbcTemplate namedParamJdbcTemplate = new NamedParameterJdbcTemplate(dataSource);
			List<TrainingType> tablesList = getTablesList(obj);
			List<TrainingType> list = getDataDetails(obj);
			obj.setdList(list);

//			String disableQry = "Alter Table la_file_type NOCHECK Constraint All ";
			BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(obj);		 
//			namedParamJdbcTemplate.update(disableQry, paramSource);	
			
			String  updatereferenceTableQry = "UPDATE la_file_type SET la_file_type= :value_new WHERE la_file_type= :value_old " ;
			paramSource = new BeanPropertySqlParameterSource(obj);		 
			count = namedParamJdbcTemplate.update(updatereferenceTableQry, paramSource);	
			
			for (TrainingType bObj : obj.getdList()) {
				
				String updateTableQry = "UPDATE "+bObj.getTable_name()+" SET "+bObj.getColumn_name()+" =:value_new WHERE "+bObj.getColumn_name()+"= :value_old " ;
				
				 paramSource = new BeanPropertySqlParameterSource(obj);		 
				 namedParamJdbcTemplate.update(updateTableQry, paramSource);	
			}
//			String  enableQry =	"Alter Table la_file_type CHECK Constraint All";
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
	public boolean deleteLAFileType(TrainingType obj) throws Exception {
		boolean flag = false;
		int count = 0;
		try {
			NamedParameterJdbcTemplate namedParamJdbcTemplate = new NamedParameterJdbcTemplate(dataSource);

			String deleteQry ="DELETE from la_file_type WHERE la_file_type= :la_file_type; ";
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
				    "AND ccu.table_name='la_file_type' " +
				    "AND tc.table_schema='public'";
			
			tablesList = jdbcTemplate.query( qry, new BeanPropertyRowMapper<TrainingType>(TrainingType.class));	
			for(TrainingType tName : tablesList) {
				String name = tName.getTable_name();

				if (name == null) {
				    continue;
				}
				name = name.replaceAll("[_]", " ");  
				 String regex = "\\b(.)(.*?)\\b";
			     String captilizedName = Pattern.compile(regex).matcher(name).replaceAll(
			            matche -> matche.group(1).toUpperCase() + matche.group(2)
			     );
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
				    "AND ccu.table_name='la_file_type' " +
				    "AND tc.table_schema='public'";
			
			 list = jdbcTemplate.query( qry, new BeanPropertyRowMapper<TrainingType>(TrainingType.class));		
		}catch(Exception e){ 
			e.printStackTrace();
			throw new Exception(e);
		}
		return list;
	}

}
