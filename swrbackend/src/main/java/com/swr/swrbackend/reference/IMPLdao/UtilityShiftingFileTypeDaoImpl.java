package com.swr.swrbackend.reference.IMPLdao;



import java.util.List;


import javax.sql.DataSource;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.BeanPropertyRowMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.namedparam.BeanPropertySqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

import com.swr.swrbackend.reference.Idao.UtilityShiftingFileTypeDao;
import com.swr.swrbackend.reference.model.Safety;

@Repository
public class UtilityShiftingFileTypeDaoImpl implements UtilityShiftingFileTypeDao{

	@Autowired
	DataSource dataSource;
	
	@Autowired
	JdbcTemplate jdbcTemplate ;

	@Override
	public boolean addUtilityShiftingFileType(Safety obj) throws Exception {
		boolean flag = false;
		try {
			NamedParameterJdbcTemplate namedParamJdbcTemplate = new NamedParameterJdbcTemplate(dataSource);
			String insertQry = "INSERT INTO utility_shifting_file_type"
					+ "( utility_shifting_file_type) VALUES (:utility_shifting_file_type)";
			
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
	                "    tc.table_name AS tName, " +
	                "    kcu.column_name AS column_name, " +
	                "    ccu.table_name AS referenced_table_name, " +
	                "    ccu.column_name AS referenced_column_name " +
	                "FROM information_schema.table_constraints tc " +
	                "JOIN information_schema.key_column_usage kcu " +
	                "  ON tc.constraint_name = kcu.constraint_name " +
	                " AND tc.table_schema = kcu.table_schema " +
	                "JOIN information_schema.constraint_column_usage ccu " +
	                "  ON ccu.constraint_name = tc.constraint_name " +
	                " AND ccu.table_schema = tc.table_schema " +
	                "WHERE tc.constraint_type = 'FOREIGN KEY' " +
	                "AND ccu.table_name = 'utility_shifting_file_type' " +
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
		                "    tc.table_name AS table_name, " +
		                "    kcu.column_name AS column_name, " +
		                "    ccu.table_name AS referenced_table_name, " +
		                "    ccu.column_name AS referenced_column_name " +
		                "FROM information_schema.table_constraints tc " +
		                "JOIN information_schema.key_column_usage kcu " +
		                "  ON tc.constraint_name = kcu.constraint_name " +
		                " AND tc.table_schema = kcu.table_schema " +
		                "JOIN information_schema.constraint_column_usage ccu " +
		                "  ON ccu.constraint_name = tc.constraint_name " +
		                " AND ccu.table_schema = tc.table_schema " +
		                "WHERE tc.constraint_type = 'FOREIGN KEY' " +
		                "AND ccu.table_name = 'utility_shifting_file_type' " +
		                "ORDER BY tc.table_name";
			
			 list = jdbcTemplate.query( qry, new BeanPropertyRowMapper<Safety>(Safety.class));		
		}catch(Exception e){ 
			e.printStackTrace();
			throw new Exception(e);
		}
		return list;
	}



	@Override
	public boolean updateUtilityShiftingFileType(Safety obj) throws Exception {
		boolean flag = false;
		int count = 0;
		try {
			NamedParameterJdbcTemplate namedParamJdbcTemplate = new NamedParameterJdbcTemplate(dataSource);
			List<Safety> tablesList = getTablesList(obj);
			List<Safety> list = getDataDetails(obj);
			obj.setDList(list);

//			String disableQry = "Alter Table utility_shifting_file_type NOCHECK Constraint All ";
			BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(obj);		 
//			namedParamJdbcTemplate.update(disableQry, paramSource);	
			
			String  updatereferenceTableQry = "UPDATE utility_shifting_file_type SET utility_shifting_file_type= :value_new WHERE utility_shifting_file_type= :value_old " ;
			paramSource = new BeanPropertySqlParameterSource(obj);		 
			count = namedParamJdbcTemplate.update(updatereferenceTableQry, paramSource);	
			
			for (Safety bObj : obj.getDList()) {
				
				String updateTableQry = "UPDATE "+bObj.getTable_name()+" SET "+bObj.getColumn_name()+" =:value_new WHERE "+bObj.getColumn_name()+"= :value_old " ;
				
				 paramSource = new BeanPropertySqlParameterSource(obj);		 
				 namedParamJdbcTemplate.update(updateTableQry, paramSource);	
			}
//			String  enableQry =	"Alter Table utility_shifting_file_type CHECK Constraint All";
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
	public boolean deleteUtilityShiftingFileType(Safety obj) throws Exception {
		boolean flag = false;
		int count = 0;
		try {
			NamedParameterJdbcTemplate namedParamJdbcTemplate = new NamedParameterJdbcTemplate(dataSource);

			String deleteQry ="DELETE from utility_shifting_file_type WHERE utility_shifting_file_type= :utility_shifting_file_type; ";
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
	public Safety getUtilityShiftingFileTypeList(Safety obj) throws Exception {
		List<Safety> objsList = null;
		List<Safety> objsList1 = null;
		Safety sObj =null;
		try {
			String qry ="select utility_shifting_file_type from utility_shifting_file_type ";
			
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
					
					qry1 = qry1 +"select "+bObj.getColumn_name()+" as utility_shifting_file_type,count("+bObj.getColumn_name()+") as count,'"+bObj.getTable_name()+"' as tName from "+bObj.getTable_name()+" where "+bObj.getColumn_name()+" <> '' group by "+bObj.getColumn_name()+"  ";
					if( list.size() >  i) {
						qry1 = qry1 + " UNION ";
						i++;
					}
				}
				objsList1 = jdbcTemplate.query( qry1, new BeanPropertyRowMapper<Safety>(Safety.class));
				obj.setDList(objsList1);
				obj.setCountList(objsList1);
				if(objsList1.size() > 0) {
					Object[] pValues  = new Object[objsList1.size()];
					  String qry2 = "select utility_shifting_file_type from utility_shifting_file_type where utility_shifting_file_type NOT IN (?";
	
						int j =0, p=1;
						for (Safety aObj : obj.getDList()) {
							pValues[j++] = aObj.getUtility_shifting_file_type();							if( objsList1.size() >  p) {
								qry2 = qry2 + ",?";
								p++;
							}
						}
						qry2 = qry2 + ")";
						objsList1 = jdbcTemplate.query( qry2,pValues, new BeanPropertyRowMapper<Safety>(Safety.class));
						obj.setDList(objsList1);
						
				}else {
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
	public List<Safety> getUtilityShiftingFileTypeList() throws Exception {
		List<Safety> objsList = null;
		try {
			String qry ="select utility_shifting_file_type from utility_shifting_file_type ";
			objsList = jdbcTemplate.query( qry, new BeanPropertyRowMapper<Safety>(Safety.class));	
		}catch(Exception e){ 
		throw new Exception(e);
		}
		return objsList;
	}	


}

