package com.swr.swrbackend.reference.IMPLdao;

import java.util.ArrayList;
import java.util.List;

import javax.sql.DataSource;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.BeanPropertyRowMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.namedparam.BeanPropertySqlParameterSource;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

import com.swr.swrbackend.reference.Idao.UtilityRequirementStageDao;
import com.swr.swrbackend.reference.model.Safety;

@Repository
public class UtilityRequirementStageDaoImpl implements UtilityRequirementStageDao{

	@Autowired
	DataSource dataSource;
	
	@Autowired
	JdbcTemplate jdbcTemplate ;

	@Override
	public boolean addUtilityRequirementStage(Safety obj) throws Exception {
		boolean flag = false;
		try {
			NamedParameterJdbcTemplate namedParamJdbcTemplate = new NamedParameterJdbcTemplate(dataSource);
			String insertQry = "INSERT INTO utility_requirement_stage"
					+ "( requirement_stage) VALUES (:requirement_stage)";
			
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
		                " tc.table_name, " +
		                " kcu.column_name, " +
		                " ccu.table_name AS referenced_table_name, " +
		                " ccu.column_name AS referenced_column_name " +
		                "FROM information_schema.table_constraints tc " +
		                "JOIN information_schema.key_column_usage kcu " +
		                " ON tc.constraint_name = kcu.constraint_name " +
		                "JOIN information_schema.constraint_column_usage ccu " +
		                " ON ccu.constraint_name = tc.constraint_name " +
		                "WHERE tc.constraint_type='FOREIGN KEY' " +
		                "AND ccu.table_name='utility_requirement_stage' " +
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
	                " tc.table_name, " +
	                " kcu.column_name, " +
	                " ccu.table_name AS referenced_table_name, " +
	                " ccu.column_name AS referenced_column_name " +
	                "FROM information_schema.table_constraints tc " +
	                "JOIN information_schema.key_column_usage kcu " +
	                " ON tc.constraint_name = kcu.constraint_name " +
	                "JOIN information_schema.constraint_column_usage ccu " +
	                " ON ccu.constraint_name = tc.constraint_name " +
	                "WHERE tc.constraint_type='FOREIGN KEY' " +
	                "AND ccu.table_name='utility_requirement_stage' " +
	                "ORDER BY tc.table_name";
			
			 list = jdbcTemplate.query( qry, new BeanPropertyRowMapper<Safety>(Safety.class));		
		}catch(Exception e){ 
			e.printStackTrace();
			throw new Exception(e);
		}
		return list;
	}



	@Override
	public boolean updateUtilityRequirementStage(Safety obj) throws Exception {
		boolean flag = false;
		int count = 0;
		try {
			NamedParameterJdbcTemplate namedParamJdbcTemplate = new NamedParameterJdbcTemplate(dataSource);
			List<Safety> tablesList = getTablesList(obj);
			List<Safety> list = getDataDetails(obj);
			obj.setDList(list);

//			String disableQry = "Alter Table utility_requirement_stage NOCHECK Constraint All ";
			BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(obj);		 
//			namedParamJdbcTemplate.update(disableQry, paramSource);	
			
			String  updatereferenceTableQry = "UPDATE utility_requirement_stage SET requirement_stage= :value_new WHERE requirement_stage= :value_old " ;
			paramSource = new BeanPropertySqlParameterSource(obj);		 
			count = namedParamJdbcTemplate.update(updatereferenceTableQry, paramSource);	
			
			for (Safety bObj : obj.getDList()) {
				
				String updateTableQry = "UPDATE "+bObj.getTable_name()+" SET "+bObj.getColumn_name()+" =:value_new WHERE "+bObj.getColumn_name()+"= :value_old " ;
				
				 paramSource = new BeanPropertySqlParameterSource(obj);		 
				 namedParamJdbcTemplate.update(updateTableQry, paramSource);	
			}
//			String  enableQry =	"Alter Table utility_requirement_stage CHECK Constraint All";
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
	public boolean deleteUtilityRequirementStage(Safety obj) throws Exception {
		boolean flag = false;
		int count = 0;
		try {
			NamedParameterJdbcTemplate namedParamJdbcTemplate = new NamedParameterJdbcTemplate(dataSource);

			String deleteQry ="DELETE from utility_requirement_stage WHERE requirement_stage= :requirement_stage; ";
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
	public Safety getUtilityRequirementStagesList(Safety obj) throws Exception {
		List<Safety> objsList = null;
		List<Safety> objsList1 = null;
		Safety sObj =null;
		try {
			String qry ="select requirement_stage from utility_requirement_stage ";
			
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
					
					qry1 +=
						    "SELECT " + bObj.getColumn_name() +
						    " AS requirement_stage," +
						    " COUNT(" + bObj.getColumn_name() + ") AS count," +
						    " '" + bObj.getTable_name() + "' AS tName" +
						    " FROM " + bObj.getTable_name() +
						    " WHERE " + bObj.getColumn_name() + " IS NOT NULL" +
						    " GROUP BY " + bObj.getColumn_name();					if( list.size() >  i) {
						qry1 = qry1 + " UNION ";
						i++;
					}
				}
				objsList1 = jdbcTemplate.query( qry1, new BeanPropertyRowMapper<Safety>(Safety.class));
				obj.setDList(objsList1);
				obj.setCountList(objsList1);
				if(objsList1.size() > 0) {
					List<String> values = new ArrayList<>();

					for (Safety aObj : obj.getDList()) {
					    values.add(aObj.getRequirement_stage());
					}

					MapSqlParameterSource params =
					        new MapSqlParameterSource();

					params.addValue("values", values);

					NamedParameterJdbcTemplate np =
					        new NamedParameterJdbcTemplate(dataSource);

					String qry2 =
					    "SELECT requirement_stage " +
					    "FROM utility_requirement_stage " +
					    "WHERE requirement_stage NOT IN (:values)";

					objsList1 = np.query(
					        qry2,
					        params,
					        new BeanPropertyRowMapper<>(Safety.class));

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
	public List<Safety> getUtilityRequirementStagesList() throws Exception {
		List<Safety> objsList = null;
		try {
			String qry ="select requirement_stage from utility_requirement_stage ";
			objsList = jdbcTemplate.query( qry, new BeanPropertyRowMapper<Safety>(Safety.class));	
		}catch(Exception e){ 
		throw new Exception(e);
		}
		return objsList;
	}	


}

