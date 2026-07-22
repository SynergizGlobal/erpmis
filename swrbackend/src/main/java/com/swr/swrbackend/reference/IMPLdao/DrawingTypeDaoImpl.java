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

import com.swr.swrbackend.reference.Idao.DrawingTypeDao;
import com.swr.swrbackend.reference.model.TrainingType;

@Repository
public class DrawingTypeDaoImpl implements DrawingTypeDao{

	@Autowired
	DataSource dataSource;

	@Autowired
	JdbcTemplate jdbcTemplate ;

	@Override
	public List<TrainingType> getDrawingTypesList() throws Exception {
		List<TrainingType> objsList = null;
		try {
			String qry ="select drawing_type,drawing_type_code as drawing_code from drawing_type";
			objsList = jdbcTemplate.query(qry,new BeanPropertyRowMapper<TrainingType>(TrainingType.class));	
		}catch(Exception e){ 
			throw new Exception(e);
		}
		return objsList;
	}

	@Override
	public boolean addDrawingType(TrainingType obj) throws Exception {

	    NamedParameterJdbcTemplate jdbcTemplate = new NamedParameterJdbcTemplate(dataSource);

	    try {

	        BeanPropertySqlParameterSource paramSource =
	                new BeanPropertySqlParameterSource(obj);

	        // Check duplicate Drawing Type or Drawing Code
	        String checkQry =
	                "SELECT COUNT(*) FROM drawing_type " +
	                "WHERE LOWER(drawing_type) = LOWER(:drawing_type) " +
	                "OR LOWER(drawing_type_code) = LOWER(:drawing_code)";

	        Integer duplicateCount = jdbcTemplate.queryForObject(
	                checkQry,
	                paramSource,
	                Integer.class);

	        if (duplicateCount != null && duplicateCount > 0) {
	            return false;
	        }

	        String insertQry =
	                "INSERT INTO drawing_type (drawing_type, drawing_type_code) " +
	                "VALUES (:drawing_type, :drawing_code)";

	        int count = jdbcTemplate.update(insertQry, paramSource);

	        return count > 0;

	    } catch (Exception e) {
	        e.printStackTrace();
	        throw new Exception(e);
	    }
	}

	@Override
	public TrainingType getDrawingTypeDetails(TrainingType obj) throws Exception {

		List<TrainingType> objsList = null;
		List<TrainingType> objsList1 = null;

		try {

			String qry ="select drawing_type,drawing_type_code as drawing_code  from drawing_type";

			objsList = jdbcTemplate.query(qry,new BeanPropertyRowMapper<TrainingType>(TrainingType.class));		

			obj.setdList1(objsList);

			List<TrainingType> tablesList = getTablesList(obj);
			obj.setTablesList(tablesList);

			if(tablesList.size() > 0) {

				List<TrainingType> list = getDataDetails(obj);
				obj.setdList(list);

				String qry1 = "";
				int i = 1;

				for (TrainingType bObj : obj.getdList()) {

					qry1 = qry1 +
							"select "+bObj.getColumn_name()+" as drawing_type,"+bObj.getColumn_name()+" as drawing_code," +
							"count("+bObj.getColumn_name()+") as count," +
							"'"+bObj.getTable_name()+"' as tName " +
							"from "+bObj.getTable_name()+" where "+bObj.getColumn_name()+" <> '' group by "+bObj.getColumn_name()+" ";

					if(list.size() > i) {
						qry1 = qry1 + " UNION ";
						i++;
					}
				}

				objsList1 = jdbcTemplate.query(qry1,new BeanPropertyRowMapper<TrainingType>(TrainingType.class));

				obj.setdList(objsList1);
				obj.setCountList(objsList1);

				if(objsList1.size() > 0) {

					Object[] pValues  = new Object[objsList1.size()];

					String qry2 = "select drawing_type,drawing_type_code as drawing_code from drawing_type where drawing_type NOT IN (?";

					int j =0,p=1;

					for (TrainingType aObj : obj.getdList()) {

						pValues[j++] = aObj.getDrawing_type();

						if(objsList1.size() > p) {
							qry2 = qry2 + ",?";
							p++;
						}
					}

					qry2 = qry2 + ")";

					objsList1 = jdbcTemplate.query(qry2,pValues,new BeanPropertyRowMapper<TrainingType>(TrainingType.class));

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
		                "       kcu.column_name AS column_name, " +
		                "       ccu.table_name AS referenced_table_name, " +
		                "       ccu.column_name AS referenced_column_name " +
		                "FROM information_schema.table_constraints tc " +
		                "JOIN information_schema.key_column_usage kcu " +
		                "  ON tc.constraint_name = kcu.constraint_name " +
		                " AND tc.table_schema = kcu.table_schema " +
		                "JOIN information_schema.constraint_column_usage ccu " +
		                "  ON ccu.constraint_name = tc.constraint_name " +
		                " AND ccu.table_schema = tc.table_schema " +
		                "WHERE tc.constraint_type = 'FOREIGN KEY' " +
		                "AND ccu.table_name = 'drawing_type' " +
		                "ORDER BY tc.table_name";

			tablesList = jdbcTemplate.query(qry,new BeanPropertyRowMapper<TrainingType>(TrainingType.class));	

			for(TrainingType tName : tablesList) {

				String name = tName.gettName();
				name = name.replaceAll("[_]"," ");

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
		                "       kcu.column_name AS column_name, " +
		                "       ccu.table_name AS referenced_table_name, " +
		                "       ccu.column_name AS referenced_column_name " +
		                "FROM information_schema.table_constraints tc " +
		                "JOIN information_schema.key_column_usage kcu " +
		                "  ON tc.constraint_name = kcu.constraint_name " +
		                " AND tc.table_schema = kcu.table_schema " +
		                "JOIN information_schema.constraint_column_usage ccu " +
		                "  ON ccu.constraint_name = tc.constraint_name " +
		                " AND ccu.table_schema = tc.table_schema " +
		                "WHERE tc.constraint_type = 'FOREIGN KEY' " +
		                "AND ccu.table_name = 'drawing_type' " +
		                "ORDER BY tc.table_name";

			list = jdbcTemplate.query(qry,new BeanPropertyRowMapper<TrainingType>(TrainingType.class));		

		}catch(Exception e){ 
			e.printStackTrace();
			throw new Exception(e);
		}

		return list;
	}

	@Override
	public boolean updateDrawingType(TrainingType obj) throws Exception {

		boolean flag = false;
		int count = 0;

		try {

			NamedParameterJdbcTemplate namedParamJdbcTemplate = new NamedParameterJdbcTemplate(dataSource);

			List<TrainingType> tablesList = getTablesList(obj);
			List<TrainingType> list = getDataDetails(obj);

			obj.setdList(list);

//			String disableQry = "Alter Table drawing_type NOCHECK Constraint All";
			BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(obj);
//			namedParamJdbcTemplate.update(disableQry,paramSource);

			String updatereferenceTableQry =
					"UPDATE drawing_type SET drawing_type=:value_new,drawing_type_code=:drawing_code_new WHERE drawing_type=:value_old";

			paramSource = new BeanPropertySqlParameterSource(obj);
			count = namedParamJdbcTemplate.update(updatereferenceTableQry,paramSource);

			for (TrainingType bObj : obj.getdList()) {

//				String updateTableQry =
//						"UPDATE "+bObj.getTable_name()+" SET "+bObj.getColumn_name()+"=:value_new WHERE "+bObj.getColumn_name()+"=:value_old";
//
//				paramSource = new BeanPropertySqlParameterSource(obj);
//				namedParamJdbcTemplate.update(updateTableQry,paramSource);
			}

			String enableQry ="Alter Table drawing_type CHECK Constraint All";

			paramSource = new BeanPropertySqlParameterSource(obj);
			namedParamJdbcTemplate.update(enableQry,paramSource);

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
	public boolean deleteDrawingType(TrainingType obj) throws Exception {

		boolean flag = false;
		int count = 0;

		try {

			NamedParameterJdbcTemplate namedParamJdbcTemplate = new NamedParameterJdbcTemplate(dataSource);

			String deleteQry ="DELETE from drawing_type WHERE drawing_type=:drawing_type";

			BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(obj);

			count = namedParamJdbcTemplate.update(deleteQry,paramSource);

			if(count > 0) {
				flag = true;
			}

		}catch(Exception e){ 
			throw new Exception(e);
		}

		return flag;
	}
}