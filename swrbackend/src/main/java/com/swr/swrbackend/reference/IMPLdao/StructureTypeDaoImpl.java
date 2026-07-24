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

import com.swr.swrbackend.reference.Idao.StructureTypeDao;
import com.swr.swrbackend.reference.model.Safety;
import com.swr.swrbackend.reference.model.TrainingType;


@Repository
public class StructureTypeDaoImpl implements StructureTypeDao{


	@Autowired
	DataSource dataSource;
	
	@Autowired
	JdbcTemplate jdbcTemplate ;

	@Override
	public List<Safety> getStructureTypesList() throws Exception {
		List<Safety> objsList = null;
		try {
			String qry ="select structure_type from structure_type ";
			objsList = jdbcTemplate.query( qry, new BeanPropertyRowMapper<Safety>(Safety.class));	
		}catch(Exception e){ 
		throw new Exception(e);
		}
		return objsList;
	}

	@Override
	public boolean addStructureType(Safety obj) throws Exception {

	    try {

	        NamedParameterJdbcTemplate jdbcTemplate =
	                new NamedParameterJdbcTemplate(dataSource);

	        BeanPropertySqlParameterSource paramSource =
	                new BeanPropertySqlParameterSource(obj);

	        // Check duplicate
	        String checkQry =
	                "SELECT COUNT(*) FROM structure_type " +
	                "WHERE LOWER(structure_type)=LOWER(:structure_type)";

	        Integer count = jdbcTemplate.queryForObject(
	                checkQry,
	                paramSource,
	                Integer.class);

	        if (count != null && count > 0) {
	            return false;
	        }

	        String insertQry =
	                "INSERT INTO structure_type(structure_type) " +
	                "VALUES(:structure_type)";

	        return jdbcTemplate.update(insertQry, paramSource) > 0;

	    } catch (Exception e) {
	        e.printStackTrace();
	        throw new Exception(e);
	    }
	}

	@Override
	public TrainingType getStructureTypeDetails(TrainingType obj) throws Exception {
		List<TrainingType> objsList = null;
		List<TrainingType> objsList1 = null;
		TrainingType sObj =null;
		try {
			String qry ="select structure_type from structure_type ";
			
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
					
					qry1 = qry1 +"select "+bObj.getColumn_name()+" as structure_type,count("+bObj.getColumn_name()+") as count,'"+bObj.getTable_name()+"' as tName from "+bObj.getTable_name()+" where "+bObj.getColumn_name()+" <> '' group by "+bObj.getColumn_name()+"  ";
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
					  String qry2 = "select structure_type from structure_type where structure_type NOT IN (?";
	
						int j =0, p=1;
						for (TrainingType aObj : obj.getdList()) {
							pValues[j++] = aObj.getStructure_type();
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
				    "AND ccu.table_name = 'structure_type' " +
				    "AND tc.table_schema = 'public' " +
				    "ORDER BY tc.table_name, kcu.ordinal_position";
			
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
				    "AND ccu.table_name = 'structure_type' " +
				    "AND tc.table_schema = 'public' " +
				    "ORDER BY tc.table_name, kcu.ordinal_position";
			
			 list = jdbcTemplate.query( qry, new BeanPropertyRowMapper<TrainingType>(TrainingType.class));		
		}catch(Exception e){ 
			e.printStackTrace();
			throw new Exception(e);
		}
		return list;
	}


	@Override
	public boolean updateStructureType(TrainingType obj) throws Exception {
		boolean flag = false;
		int count = 0;
		try {
			NamedParameterJdbcTemplate namedParamJdbcTemplate = new NamedParameterJdbcTemplate(dataSource);
			List<TrainingType> tablesList = getTablesList(obj);
			List<TrainingType> list = getDataDetails(obj);
			obj.setdList(list);

//			String disableQry = "Alter Table structure_type NOCHECK Constraint All ";
			BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(obj);		 
//			namedParamJdbcTemplate.update(disableQry, paramSource);	
			
			String  updatereferenceTableQry = "UPDATE structure_type SET structure_type= :value_new WHERE structure_type= :value_old " ;
			paramSource = new BeanPropertySqlParameterSource(obj);		 
			count = namedParamJdbcTemplate.update(updatereferenceTableQry, paramSource);	
			
			for (TrainingType bObj : obj.getdList()) {
				
				String updateTableQry = "UPDATE "+bObj.getTable_name()+" SET "+bObj.getColumn_name()+" =:value_new WHERE "+bObj.getColumn_name()+"= :value_old " ;
				
				 paramSource = new BeanPropertySqlParameterSource(obj);		 
				 namedParamJdbcTemplate.update(updateTableQry, paramSource);	
			}
//			String  enableQry =	"Alter Table structure_type CHECK Constraint All";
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
	public boolean deleteStructureType(TrainingType obj) throws Exception {
		boolean flag = false;
		int count = 0;
		try {
			NamedParameterJdbcTemplate namedParamJdbcTemplate = new NamedParameterJdbcTemplate(dataSource);

			String deleteQry ="DELETE from structure_type WHERE structure_type= :structure_type; ";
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