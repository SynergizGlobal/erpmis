package com.swr.swrbackend.reference.IMPLdao;

import java.util.List;


import javax.sql.DataSource;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.BeanPropertyRowMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.namedparam.BeanPropertySqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

import com.swr.swrbackend.reference.Idao.DepartmentDao;
import com.swr.swrbackend.reference.model.TrainingType;
@Repository
public class DepartmentDaoImpl implements DepartmentDao{
	@Autowired
	DataSource dataSource;
	
	@Autowired
	JdbcTemplate jdbcTemplate ;

	@Override
	public List<TrainingType> getDepartmentsList() throws Exception {
		List<TrainingType> objsList = null;
		try {
			String qry ="select department, department_name, contract_id_code from department ";
			objsList = jdbcTemplate.query( qry, new BeanPropertyRowMapper<TrainingType>(TrainingType.class));	
		}catch(Exception e){ 
		throw new Exception(e);
		}
		return objsList;
	}

	@Override
	public boolean addDepartment(TrainingType obj) throws Exception {
		boolean flag = false;
		try {
			NamedParameterJdbcTemplate namedParamJdbcTemplate = new NamedParameterJdbcTemplate(dataSource);
			String insertQry = "INSERT INTO department"
					+ "( department, department_name, contract_id_code) VALUES (:department, :department_name, :contract_id_code)";
			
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
	public TrainingType getDpartmentDetails(TrainingType obj) throws Exception {
		List<TrainingType> objsList = null;
		List<TrainingType> objsList1 = null;
		TrainingType sObj =null;
		try {
			String qry ="select department, department_name, contract_id_code from department ";
			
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
					
					qry1 = qry1 +"select "+bObj.getColumn_name()+" as department,count("+bObj.getColumn_name()+") as count,'"+bObj.getTable_name()+"' as tName from ["+bObj.getTable_name()+"] where "+bObj.getColumn_name()+" <> '' group by "+bObj.getColumn_name()+"  ";
					if( list.size() >  i) {
						qry1 = qry1 + " UNION ";
						i++;
					}
				}
				objsList1 = jdbcTemplate.query( qry1, new BeanPropertyRowMapper<TrainingType>(TrainingType.class));
				obj.setdList(objsList1);
				obj.setCountList(objsList1);
				if(objsList1.size() > 0) {
					String qry2 = "select department, department_name, contract_id_code from department where department NOT IN (?";
		
					Object[] pValues = new Object[objsList1.size()];
					int j =0, p=1;
					for (TrainingType aObj : obj.getdList()) {
						pValues[j++] = aObj.getDepartment();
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
			String qry = "select  object_name(fkx.fkeyid) as tName,\r\n" + 
					"        \r\n" + 
					"        col_name(fkx.fkeyid, fkx.fkey) as COLUMN_NAME,\r\n" + 
					"		'' as CONSTRAINT_NAME,\r\n" + 
					"        object_name(fkx.rkeyid) as REFERENCED_TABLE_NAME,\r\n" + 
					"        col_name(fkx.rkeyid, fkx.rkey) as REFERENCED_COLUMN_NAME\r\n" + 
					"from sysforeignkeys fkx \r\n" + 
					"inner join sys.tables t on object_name(fkx.rkeyid)=t.name \r\n" + 
					"inner join sys.schemas s on s.schema_id=t.schema_id \r\n" + 
					"where object_name(fkx.rkeyid)='department' and s.name='dbo'\r\n" + 
					"order by object_name(fkx.fkeyid), fkx.keyno";
			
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
			String qry = "select  object_name(fkx.fkeyid) as TABLE_NAME,\r\n" + 
					"        \r\n" + 
					"        col_name(fkx.fkeyid, fkx.fkey) as COLUMN_NAME,\r\n" + 
					"		'' as CONSTRAINT_NAME,\r\n" + 
					"        object_name(fkx.rkeyid) as REFERENCED_TABLE_NAME,\r\n" + 
					"        col_name(fkx.rkeyid, fkx.rkey) as REFERENCED_COLUMN_NAME\r\n" + 
					"from sysforeignkeys fkx \r\n" + 
					"inner join sys.tables t on object_name(fkx.rkeyid)=t.name \r\n" + 
					"inner join sys.schemas s on s.schema_id=t.schema_id \r\n" + 
					"where object_name(fkx.rkeyid)='department' and s.name='dbo'\r\n" + 
					"order by object_name(fkx.fkeyid), fkx.keyno";
			
			 list = jdbcTemplate.query( qry, new BeanPropertyRowMapper<TrainingType>(TrainingType.class));		
		}catch(Exception e){ 
			e.printStackTrace();
			throw new Exception(e);
		}
		return list;
	}
//
//	@Override
//	public boolean updateDepartment(TrainingType obj) throws Exception {
//		boolean flag = false;
//		int count = 0;
//		try {
//			NamedParameterJdbcTemplate namedParamJdbcTemplate = new NamedParameterJdbcTemplate(dataSource);
//			List<TrainingType> tablesList = getTablesList(obj);
//			List<TrainingType> list = getDataDetails(obj);
//			obj.setdList(list);
//
//			String disableQry = "Alter Table department NOCHECK Constraint All ";
//			BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(obj);		 
//			namedParamJdbcTemplate.update(disableQry, paramSource);	
//			
//			String  updatereferenceTableQry = "UPDATE department SET department= :department_new,department_name= :department_name_new,contract_id_code= :department_code_new WHERE department= :department_old " ;
//			paramSource = new BeanPropertySqlParameterSource(obj);		 
//			count = namedParamJdbcTemplate.update(updatereferenceTableQry, paramSource);	
//			
//			for (TrainingType bObj : obj.getdList()) {
//				
//				String updateTableQry = "UPDATE "+bObj.getTable_name()+" SET "+bObj.getColumn_name()+" =:department_new WHERE "+bObj.getColumn_name()+"= :department_old " ;
//				
//				 paramSource = new BeanPropertySqlParameterSource(obj);		 
//				 namedParamJdbcTemplate.update(updateTableQry, paramSource);	
//			}
//			String  enableQry =	"Alter Table department CHECK Constraint All";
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
	public boolean updateDepartment(TrainingType obj) throws Exception {
	    boolean flag = false;
	    int count = 0;
	    try {
	        NamedParameterJdbcTemplate namedParamJdbcTemplate = new NamedParameterJdbcTemplate(dataSource);
	        List<TrainingType> tablesList = getTablesList(obj);
	        List<TrainingType> list = getDataDetails(obj);
	        obj.setdList(list);

	        String disableQry = "Alter Table department NOCHECK Constraint All ";
	        BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(obj);		 
	        namedParamJdbcTemplate.update(disableQry, paramSource);	
	        
	        String updatereferenceTableQry = "UPDATE department SET department= :department_new,department_name= :department_name_new,contract_id_code= :department_code_new WHERE department= :department_old ";
	        paramSource = new BeanPropertySqlParameterSource(obj);		 
	        count = namedParamJdbcTemplate.update(updatereferenceTableQry, paramSource);	
	        
	        for (TrainingType bObj : obj.getdList()) {
	            // FIX: Wrap table name in brackets for SQL Server reserved keywords
	            String tableName = bObj.getTable_name();
	            String updateTableQry = "UPDATE [" + tableName + "] SET " + bObj.getColumn_name() + " = :department_new WHERE " + bObj.getColumn_name() + " = :department_old";
	            
	            paramSource = new BeanPropertySqlParameterSource(obj);		 
	            namedParamJdbcTemplate.update(updateTableQry, paramSource);	
	        }
	        
	        String enableQry = "Alter Table department CHECK Constraint All";
	        paramSource = new BeanPropertySqlParameterSource(obj);	
	        namedParamJdbcTemplate.update(enableQry, paramSource);
	        
	        if(count > 0) {
	            flag = true;
	        }
	    } catch(Exception e) { 
	        e.printStackTrace();
	        throw new Exception(e);
	    }
	    return flag;
	}
	@Override
	public boolean deleteDepartment(TrainingType obj) throws Exception {
		boolean flag = false;
		int count = 0;
		try {
			NamedParameterJdbcTemplate namedParamJdbcTemplate = new NamedParameterJdbcTemplate(dataSource);

			String deleteQry ="DELETE FROM department WHERE department= :department; ";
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


