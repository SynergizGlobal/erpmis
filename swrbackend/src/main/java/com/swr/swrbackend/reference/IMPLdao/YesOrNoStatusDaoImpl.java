package com.swr.swrbackend.reference.IMPLdao;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import javax.sql.DataSource;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.BeanPropertyRowMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.namedparam.BeanPropertySqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

import com.swr.swrbackend.reference.Idao.YesOrNoStatusDao;
import com.swr.swrbackend.reference.model.TrainingType;

@Repository
public class YesOrNoStatusDaoImpl implements YesOrNoStatusDao{


	@Autowired
	DataSource dataSource;
	
	@Autowired
	JdbcTemplate jdbcTemplate ;

	@Override
	public TrainingType getYesOrNoStatusDetails(TrainingType obj) throws Exception {
		List<TrainingType> objsList = null;
		List<TrainingType> objsList1 = null;
		TrainingType sObj =null;
		try {
			String qry ="select yesorno from yesorno_status ";
			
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
					
					qry1 = qry1 +"select "+bObj.getColumn_name()+" as yesorno,count("+bObj.getColumn_name()+") as count,'"+bObj.getTable_name()+"' as tName from "+bObj.getTable_name()+" where "+bObj.getColumn_name()+" <> '' group by "+bObj.getColumn_name()+"  ";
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
					  String qry2 = "select yesorno from yesorno_status where yesorno NOT IN (?";
	
						int j =0, p=1;
						for (TrainingType aObj : obj.getdList()) {
							pValues[j++] = aObj.getYesorno();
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
	        String qry = "SELECT tc.table_name AS \"tName\", " +
	                "       kcu.column_name AS \"COLUMN_NAME\", " +
	                "       tc.constraint_name AS \"CONSTRAINT_NAME\", " +
	                "       ccu.table_name AS \"REFERENCED_TABLE_NAME\", " +
	                "       ccu.column_name AS \"REFERENCED_COLUMN_NAME\" " +
	                "FROM information_schema.table_constraints tc " +
	                "JOIN information_schema.key_column_usage kcu " +
	                "     ON tc.constraint_name = kcu.constraint_name " +
	                "     AND tc.table_schema = kcu.table_schema " +
	                "JOIN information_schema.constraint_column_usage ccu " +
	                "     ON tc.constraint_name = ccu.constraint_name " +
	                "     AND tc.table_schema = ccu.table_schema " +
	                "WHERE tc.constraint_type = 'FOREIGN KEY' " +
	                "  AND ccu.table_name = 'yesorno_status' " +
	                "  AND tc.table_schema = 'public' " +
	                "ORDER BY tc.table_name, kcu.ordinal_position";
			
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
	        String qry = "SELECT tc.table_name AS \"TABLE_NAME\", " +
	                "       kcu.column_name AS \"COLUMN_NAME\", " +
	                "       tc.constraint_name AS \"CONSTRAINT_NAME\", " +
	                "       ccu.table_name AS \"REFERENCED_TABLE_NAME\", " +
	                "       ccu.column_name AS \"REFERENCED_COLUMN_NAME\" " +
	                "FROM information_schema.table_constraints tc " +
	                "JOIN information_schema.key_column_usage kcu " +
	                "     ON tc.constraint_name = kcu.constraint_name " +
	                "     AND tc.table_schema = kcu.table_schema " +
	                "JOIN information_schema.constraint_column_usage ccu " +
	                "     ON tc.constraint_name = ccu.constraint_name " +
	                "     AND tc.table_schema = ccu.table_schema " +
	                "WHERE tc.constraint_type = 'FOREIGN KEY' " +
	                "  AND ccu.table_name = 'yesorno_status' " +
	                "  AND tc.table_schema = 'public' " +
	                "ORDER BY tc.table_name, kcu.ordinal_position";
			
			 list = jdbcTemplate.query( qry, new BeanPropertyRowMapper<TrainingType>(TrainingType.class));		
		}catch(Exception e){ 
			e.printStackTrace();
			throw new Exception(e);
		}
		return list;
	}



	@Override
	public boolean addYesOrNoStatus(TrainingType obj) throws Exception {
		boolean flag = false;
		try {
			NamedParameterJdbcTemplate namedParamJdbcTemplate = new NamedParameterJdbcTemplate(dataSource);
			String insertQry = "INSERT INTO yesorno_status"
					+ "( yesorno) VALUES (:yesorno)";
			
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
	public boolean updateYesOrNoStatus(TrainingType obj) throws Exception {
		boolean flag = false;
		int count = 0;
		try {
			NamedParameterJdbcTemplate namedParamJdbcTemplate = new NamedParameterJdbcTemplate(dataSource);
			List<TrainingType> tablesList = getTablesList(obj);
			List<TrainingType> list = getDataDetails(obj);
			obj.setdList(list);

			String disableQry = "Alter Table yesorno_status DISABLE TRIGGER ALL ";
			BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(obj);		 
			namedParamJdbcTemplate.update(disableQry, paramSource);	
			
			String  updatereferenceTableQry = "UPDATE yesorno_status SET yesorno= :value_new WHERE yesorno= :value_old " ;
			paramSource = new BeanPropertySqlParameterSource(obj);		 
			count = namedParamJdbcTemplate.update(updatereferenceTableQry, paramSource);	
			
			for (TrainingType bObj : obj.getdList()) {
				
				String updateTableQry = "UPDATE "+bObj.getTable_name()+" SET "+bObj.getColumn_name()+" =:value_new WHERE "+bObj.getColumn_name()+"= :value_old " ;
				
				 paramSource = new BeanPropertySqlParameterSource(obj);		 
				 namedParamJdbcTemplate.update(updateTableQry, paramSource);	
			}
			String  enableQry =	"Alter Table yesorno_status ENABLE TRIGGER ALL";
			paramSource = new BeanPropertySqlParameterSource(obj);	
			namedParamJdbcTemplate.update(enableQry, paramSource);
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
	public boolean deleteYesOrNoStatus(TrainingType obj) throws Exception {
		boolean flag = false;
		int count = 0;
		try {
			NamedParameterJdbcTemplate namedParamJdbcTemplate = new NamedParameterJdbcTemplate(dataSource);

			String deleteQry ="DELETE from yesorno_status WHERE yesorno= :yesorno; ";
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
