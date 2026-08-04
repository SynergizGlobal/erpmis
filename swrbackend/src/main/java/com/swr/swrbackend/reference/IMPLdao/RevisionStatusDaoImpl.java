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

import com.swr.swrbackend.reference.Idao.RevisionStatusDao;
import com.swr.swrbackend.reference.model.Risk;
import com.swr.swrbackend.reference.model.TrainingType;

@Repository
public class RevisionStatusDaoImpl implements RevisionStatusDao{

	@Autowired
	DataSource dataSource;
	
	@Autowired
	JdbcTemplate jdbcTemplate ;

	@Override
	public List<Risk> getRevisionStatusList() throws Exception {
		List<Risk> objsList = null;
		try {
			String qry ="select revision_status from revision_status ";
			objsList = jdbcTemplate.query( qry, new BeanPropertyRowMapper<Risk>(Risk.class));	
		}catch(Exception e){ 
		throw new Exception(e);
		}
		return objsList;
	}

	@Override
	public boolean addRevisionStatus(Risk obj) throws Exception {
		boolean flag = false;
		try {
			NamedParameterJdbcTemplate namedParamJdbcTemplate = new NamedParameterJdbcTemplate(dataSource);
			String insertQry = "INSERT INTO revision_status"
					+ "( revision_status) VALUES (:revision_status)";
			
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
	public TrainingType getRevisionStatusDetails(TrainingType obj) throws Exception {
		List<TrainingType> objsList = null;
		List<TrainingType> objsList1 = null;
		TrainingType sObj =null;
		try {
			String qry ="select revision_status from revision_status ";
			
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
					
					qry1 = qry1 +"select "+bObj.getColumn_name()+" as revision_status,count("+bObj.getColumn_name()+") as count,'"+bObj.getTable_name()+"' as tName from "+bObj.getTable_name()+" where "+bObj.getColumn_name()+" <> '' group by "+bObj.getColumn_name()+"  ";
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
					  String qry2 = "select revision_status from revision_status where revision_status NOT IN (?";
	
						int j =0, p=1;
						for (TrainingType aObj : obj.getdList()) {
							pValues[j++] = aObj.getRevision_status();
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
	            "tc.table_name AS tName, " +
	            "kcu.column_name AS column_name, " +
	            "ccu.table_name AS referenced_table_name, " +
	            "ccu.column_name AS referenced_column_name " +
	            "FROM information_schema.table_constraints tc " +
	            "JOIN information_schema.key_column_usage kcu " +
	            "ON tc.constraint_name = kcu.constraint_name " +
	            "JOIN information_schema.constraint_column_usage ccu " +
	            "ON ccu.constraint_name = tc.constraint_name " +
	            "WHERE tc.constraint_type='FOREIGN KEY' " +
	            "AND ccu.table_name='revision_status'";

	        tablesList = jdbcTemplate.query(
	                qry,
	                new BeanPropertyRowMapper<>(TrainingType.class));

	        for (TrainingType tName : tablesList) {

	            String name = tName.gettName();

	            name = name.replace("_", " ");

	            String regex = "\\b(.)(.*?)\\b";

	            String captilizedName =
	                    Pattern.compile(regex)
	                            .matcher(name)
	                            .replaceAll(m -> m.group(1).toUpperCase() + m.group(2));

	            tName.setCaptiliszedTableName(captilizedName);
	        }

	    } catch (Exception e) {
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
	            "JOIN information_schema.constraint_column_usage ccu " +
	            "ON ccu.constraint_name = tc.constraint_name " +
	            "WHERE tc.constraint_type='FOREIGN KEY' " +
	            "AND ccu.table_name='revision_status'";

	        list = jdbcTemplate.query(
	                qry,
	                new BeanPropertyRowMapper<>(TrainingType.class));

	    } catch (Exception e) {
	        throw new Exception(e);
	    }

	    return list;
	}



	@Override
	public boolean updateRevisionStatus(TrainingType obj) throws Exception {
		boolean flag = false;
		int count = 0;
		try {
			NamedParameterJdbcTemplate namedParamJdbcTemplate = new NamedParameterJdbcTemplate(dataSource);
			List<TrainingType> tablesList = getTablesList(obj);
			List<TrainingType> list = getDataDetails(obj);
			obj.setdList(list);

//			String disableQry = "Alter Table revision_status NOCHECK Constraint All ";
			BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(obj);		 
//			namedParamJdbcTemplate.update(disableQry, paramSource);	
			
			String  updatereferenceTableQry = "UPDATE revision_status SET revision_status= :value_new WHERE revision_status= :value_old " ;
			paramSource = new BeanPropertySqlParameterSource(obj);		 
			count = namedParamJdbcTemplate.update(updatereferenceTableQry, paramSource);	
			
			for (TrainingType bObj : obj.getdList()) {
				
				String updateTableQry = "UPDATE "+bObj.getTable_name()+" SET "+bObj.getColumn_name()+" =:value_new WHERE "+bObj.getColumn_name()+"= :value_old " ;
				
				 paramSource = new BeanPropertySqlParameterSource(obj);		 
				 namedParamJdbcTemplate.update(updateTableQry, paramSource);	
			}
//			String  enableQry =	"Alter Table revision_status CHECK Constraint All";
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
	public boolean deleteRevisionStatus(TrainingType obj) throws Exception {
		boolean flag = false;
		int count = 0;
		try {
			NamedParameterJdbcTemplate namedParamJdbcTemplate = new NamedParameterJdbcTemplate(dataSource);

			String deleteQry ="DELETE from revision_status WHERE revision_status= :revision_status; ";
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



