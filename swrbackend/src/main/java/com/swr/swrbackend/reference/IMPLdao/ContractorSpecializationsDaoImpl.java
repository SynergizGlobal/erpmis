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

import com.swr.swrbackend.reference.Idao.ContractorSpecializationsDao;
import com.swr.swrbackend.reference.model.TrainingType;

@Repository
public class ContractorSpecializationsDaoImpl implements ContractorSpecializationsDao{

	@Autowired
	DataSource dataSource;
	
	@Autowired
	JdbcTemplate jdbcTemplate ;

	@Override
	public List<TrainingType> getContractorSpecializationsList() throws Exception {
		List<TrainingType> objsList = null;
		try {
			String qry ="select contractor_specialization from contractor_specialization ";
			objsList = jdbcTemplate.query( qry, new BeanPropertyRowMapper<TrainingType>(TrainingType.class));	
		}catch(Exception e){ 
		throw new Exception(e);
		}
		return objsList;
	}

	@Override
	public boolean addContractorSpecialization(TrainingType obj) throws Exception {
		boolean flag = false;
		try {
			NamedParameterJdbcTemplate namedParamJdbcTemplate = new NamedParameterJdbcTemplate(dataSource);
			String insertQry = "INSERT INTO contractor_specialization"
					+ "( contractor_specialization) VALUES (:contractor_specialization)";
			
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
	public TrainingType getContractorSpecializationDetails(TrainingType obj) throws Exception {
		List<TrainingType> objsList = null;
		List<TrainingType> objsList1 = null;
		TrainingType sObj =null;
		try {
			String qry ="select contractor_specialization from contractor_specialization ";
			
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
					
					qry1 = qry1 +"select "+bObj.getColumn_name()+" as contractor_specialization,count("+bObj.getColumn_name()+") as count,'"+bObj.getTable_name()+"' as tName from "+bObj.getTable_name()+" where "+bObj.getColumn_name()+" <> '' group by "+bObj.getColumn_name()+"  ";
					if( list.size() >  i) {
						qry1 = qry1 + " UNION ";
						i++;
					}
				}
				objsList1 = jdbcTemplate.query( qry1, new BeanPropertyRowMapper<TrainingType>(TrainingType.class));
				obj.setdList(objsList1);
				obj.setCountList(objsList1);
				if(objsList1.size() > 0) {
					Object[] pValues  = new Object[objsList1.size()];
					  String qry2 = "select contractor_specialization from contractor_specialization where contractor_specialization NOT IN (?";
	
						int j =0, p=1;
						for (TrainingType aObj : obj.getdList()) {
							pValues[j++] = aObj.getContractor_specialization();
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
				        "AND ccu.table_name='contractor_specialization'";
			
			tablesList = jdbcTemplate.query( qry, new BeanPropertyRowMapper<TrainingType>(TrainingType.class));		
			for(TrainingType tName : tablesList) {
				 String name = tName.gettName();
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
				        "AND ccu.table_name='contractor_specialization'";
			
			 list = jdbcTemplate.query( qry, new BeanPropertyRowMapper<TrainingType>(TrainingType.class));		
		}catch(Exception e){ 
			e.printStackTrace();
			throw new Exception(e);
		}
		return list;
	}

//	@Override
//	public boolean updateContractorSpecialization(TrainingType obj) throws Exception {
//		boolean flag = false;
//		int count = 0;
//		try {
//			NamedParameterJdbcTemplate namedParamJdbcTemplate = new NamedParameterJdbcTemplate(dataSource);
//			List<TrainingType> tablesList = getTablesList(obj);
//			List<TrainingType> list = getDataDetails(obj);
//			obj.setdList(list);
//
//			String disableQry = "Alter Table contractor_specialization NOCHECK Constraint All ";
//			BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(obj);		 
//			namedParamJdbcTemplate.update(disableQry, paramSource);	
//			
//			String  updatereferenceTableQry = "UPDATE contractor_specialization SET contractor_specialization= :contractor_specialization_new WHERE contractor_specialization= :contractor_specialization_old " ;
//			paramSource = new BeanPropertySqlParameterSource(obj);		 
//			count = namedParamJdbcTemplate.update(updatereferenceTableQry, paramSource);	
//			
//			for (TrainingType bObj : obj.getdList()) {
//				
//				String updateTableQry = "UPDATE "+bObj.getTable_name()+" SET "+bObj.getColumn_name()+" =:contractor_specialization_new WHERE "+bObj.getColumn_name()+"= :contractor_specialization_old " ;
//				
//				 paramSource = new BeanPropertySqlParameterSource(obj);		 
//				 namedParamJdbcTemplate.update(updateTableQry, paramSource);	
//			}
//			String  enableQry =	"Alter Table contractor_specialization CHECK Constraint All";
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
	public boolean updateContractorSpecialization(TrainingType obj) throws Exception {

	    boolean flag = false;

	    try {

	        NamedParameterJdbcTemplate namedParamJdbcTemplate =
	                new NamedParameterJdbcTemplate(dataSource);

	        List<TrainingType> list = getDataDetails(obj);
	        obj.setdList(list);

	        BeanPropertySqlParameterSource paramSource =
	                new BeanPropertySqlParameterSource(obj);

	        String updateReferenceQry =
	                "UPDATE contractor_specialization " +
	                "SET contractor_specialization = :contractor_specialization_new " +
	                "WHERE contractor_specialization = :contractor_specialization_old";

	        int count = namedParamJdbcTemplate.update(updateReferenceQry, paramSource);

	        for (TrainingType bObj : obj.getdList()) {

	            String updateQry =
	                    "UPDATE " + bObj.getTable_name() +
	                    " SET " + bObj.getColumn_name() +
	                    " = :contractor_specialization_new " +
	                    " WHERE " + bObj.getColumn_name() +
	                    " = :contractor_specialization_old";

	            namedParamJdbcTemplate.update(updateQry, paramSource);
	        }

	        flag = count > 0;

	    } catch (Exception e) {
	        e.printStackTrace();
	        throw new Exception(e);
	    }

	    return flag;
	}
	
	@Override
	public boolean deleteContractorSpecialization(TrainingType obj) throws Exception {
		boolean flag = false;
		int count = 0;
		try {
			NamedParameterJdbcTemplate namedParamJdbcTemplate = new NamedParameterJdbcTemplate(dataSource);

			String deleteQry ="DELETE FROM contractor_specialization WHERE contractor_specialization= :contractor_specialization; ";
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


