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

import com.swr.swrbackend.DTO.Safety;
import com.swr.swrbackend.reference.Idao.IssueCategoryDao;
import com.swr.swrbackend.reference.model.TrainingType;
@Repository
public class IssueCategoryDaoImpl implements IssueCategoryDao{
	@Autowired
	DataSource dataSource;
	
	@Autowired
	JdbcTemplate jdbcTemplate ;

	@Override
	public List<Safety> getIssueCategoryList() throws Exception {
		List<Safety> objsList = null;
		try {
			String qry ="select category from issue_category ";
			objsList = jdbcTemplate.query( qry, new BeanPropertyRowMapper<Safety>(Safety.class));	
		}catch(Exception e){ 
		throw new Exception(e);
		}
		return objsList;
	}

	@Override
	public boolean addIssueCategory(Safety obj) throws Exception {
	    boolean flag = false;
	    try {

	        // Check duplicate (case-insensitive)
	        String checkQry =
	                "SELECT COUNT(*) FROM issue_category " +
	                "WHERE LOWER(TRIM(category)) = LOWER(TRIM(?))";

	        Integer exists = jdbcTemplate.queryForObject(
	                checkQry,
	                Integer.class,
	                obj.getCategory()
	        );

	        if (exists != null && exists > 0) {
	            throw new Exception("Issue Category already exists.");
	        }

	        NamedParameterJdbcTemplate namedParamJdbcTemplate =
	                new NamedParameterJdbcTemplate(dataSource);

	        String insertQry =
	                "INSERT INTO issue_category(category) VALUES(:category)";

	        BeanPropertySqlParameterSource paramSource =
	                new BeanPropertySqlParameterSource(obj);

	        int count = namedParamJdbcTemplate.update(insertQry, paramSource);

	        if (count > 0) {
	            flag = true;
	        }

	    } catch (Exception e) {
	        throw e;
	    }

	    return flag;
	}
	@Override
	public TrainingType getIssueCategoryDetails(TrainingType obj) throws Exception {

	    List<TrainingType> categoryList = null;
	    List<TrainingType> countList = null;

	    try {
	    	

	        // Category List
	        String qry = "SELECT category FROM issue_category";
	        categoryList = jdbcTemplate.query(qry,
	                new BeanPropertyRowMapper<>(TrainingType.class));

	        obj.setdList1(categoryList);

	        // Foreign key tables
	        List<TrainingType> tablesList = getTablesList(obj);

	        obj.setTablesList(tablesList);

	        System.out.println("tablesList size = " + tablesList.size());

	        if (!tablesList.isEmpty()) {

	            StringBuilder qry1 = new StringBuilder();

	            for (int i = 0; i < tablesList.size(); i++) {

	                TrainingType t = tablesList.get(i);

	                qry1.append("SELECT ")
	                        .append(t.getColumn_name())
	                        .append(" AS category, ")
	                        .append("COUNT(")
	                        .append(t.getColumn_name())
	                        .append(") AS count, '")
	                        .append(t.gettName())
	                        .append("' AS tName ")
	                        .append("FROM ")
	                        .append(t.gettName())
	                        .append(" WHERE ")
	                        .append(t.getColumn_name())
	                        .append(" <> '' ")
	                        .append("GROUP BY ")
	                        .append(t.getColumn_name());

	                if (i < tablesList.size() - 1) {
	                    qry1.append(" UNION ALL ");
	                }
	            }

	            System.out.println("Generated Query:");
	            System.out.println(qry1.toString());

	            countList = jdbcTemplate.query(
	                    qry1.toString(),
	                    new BeanPropertyRowMapper<>(TrainingType.class));

	            System.out.println("Count List Size = " + countList.size());

	            for (TrainingType t : countList) {
	                System.out.println(
	                        t.getCategory() + " | " +
	                        t.getCount() + " | " +
	                        t.gettName());
	            }

	            obj.setCountList(countList);
	        } else {

	            obj.setCountList(java.util.Collections.emptyList());
	        }

	    } catch (Exception e) {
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
			            "AND tc.table_schema = kcu.table_schema " +
			            "JOIN information_schema.constraint_column_usage ccu " +
			            "ON ccu.constraint_name = tc.constraint_name " +
			            "AND ccu.table_schema = tc.table_schema " +
			            "WHERE tc.constraint_type = 'FOREIGN KEY' " +
			            "AND ccu.table_name = 'issue_category'";
			
			tablesList = jdbcTemplate.query( qry, new BeanPropertyRowMapper<TrainingType>(TrainingType.class));
		    System.out.println("tablesList size = " + tablesList.size());

			for(TrainingType tName : tablesList) {
				
				 String name = tName.gettName();
				
				 if(!name.equals("issue")) {
					 String result = name.split("issue_")[1];
					 name = result.replaceAll("[_]", " ");  
				 }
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
				    "AND ccu.table_name = 'issue_category' " +
				    "AND tc.table_schema = 'public' " +
				    "ORDER BY tc.table_name, kcu.ordinal_position";
			
			list = jdbcTemplate.query(qry,
			        new BeanPropertyRowMapper<>(TrainingType.class));

			System.out.println("DataDetails Size = " + list.size());

			for (TrainingType t : list) {
			    System.out.println(
			        "table=" + t.getTable_name() +
			        " tName=" + t.gettName() +
			        " column=" + t.getColumn_name()
			    );
			}		}catch(Exception e){ 
			e.printStackTrace();
			throw new Exception(e);
		}
		return list;
	}


	@Override
	public boolean updateIssueCategory(TrainingType obj) throws Exception {
		boolean flag = false;
		int count = 0;
		try {
			NamedParameterJdbcTemplate namedParamJdbcTemplate = new NamedParameterJdbcTemplate(dataSource);
			List<TrainingType> tablesList = getTablesList(obj);
			List<TrainingType> list = getDataDetails(obj);
			obj.setdList(list);

//			String disableQry = "Alter Table issue_category NOCHECK Constraint All ";
			BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(obj);		 
//			namedParamJdbcTemplate.update(disableQry, paramSource);	
			
			String  updatereferenceTableQry = "UPDATE issue_category SET category= :value_new WHERE category= :value_old " ;
			paramSource = new BeanPropertySqlParameterSource(obj);		 
			count = namedParamJdbcTemplate.update(updatereferenceTableQry, paramSource);	
			
			for (TrainingType bObj : obj.getdList()) {
				
				String updateTableQry = "UPDATE "+bObj.getTable_name()+" SET "+bObj.getColumn_name()+" =:value_new WHERE "+bObj.getColumn_name()+"= :value_old " ;
				
				 paramSource = new BeanPropertySqlParameterSource(obj);		 
				 namedParamJdbcTemplate.update(updateTableQry, paramSource);	
			}
//			String  enableQry =	"Alter Table issue_category CHECK Constraint All";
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
	public boolean deleteIssueCategory(TrainingType obj) throws Exception {
		boolean flag = false;
		int count = 0;
		try {
			NamedParameterJdbcTemplate namedParamJdbcTemplate = new NamedParameterJdbcTemplate(dataSource);

			String deleteQry ="DELETE from issue_category WHERE category= :category; ";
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
