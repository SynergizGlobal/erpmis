package com.swr.swrbackend.reference.IMPLdao;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

import javax.sql.DataSource;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.BeanPropertyRowMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.namedparam.BeanPropertySqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.jdbc.core.namedparam.SqlParameterSource;
import org.springframework.stereotype.Repository;
import org.springframework.util.StringUtils;

import com.swr.swrbackend.DTO.Form;
import com.swr.swrbackend.reference.Idao.LeftMenuDao;
import com.swr.swrbackend.reference.model.TrainingType;


@Repository
public class LeftMenuDaoImpl implements LeftMenuDao {
	@Autowired
	DataSource dataSource;
	
	@Autowired
	JdbcTemplate jdbcTemplate ;

	@Override
	public List<TrainingType> getLeftMenuList(TrainingType obj) throws Exception {

	    List<TrainingType> objsList = null;

	    try {

	        String qry =
	                "SELECT * FROM ( " +

	                // Parent Menu
	                "SELECT " +
	                "CAST(dm.menu_id AS VARCHAR(20)) AS dashboard_id, " +
	                "dm.menu_name AS dashboard_name, " +
	                "NULL AS parent_name, " +
	                "NULL AS parent_id, " +
	                "CASE WHEN dm.status THEN 'Active' ELSE 'Inactive' END AS status, " +
	                "dm.priority AS \"order\", " +
	                "dm.level_type, " +
	                "(SELECT STRING_AGG(access_value, ',') FROM dashboard_menu_access " +
	                " WHERE menu_id = dm.menu_id AND access_type='user_role') AS user_roles, " +
	                "(SELECT STRING_AGG(access_value, ',') FROM dashboard_menu_access " +
	                " WHERE menu_id = dm.menu_id AND access_type='user_type') AS user_types, " +
	                "(SELECT STRING_AGG(access_value, ',') FROM dashboard_menu_access " +
	                " WHERE menu_id = dm.menu_id AND access_type='user') AS users " +
	                "FROM dashboard_menu dm " +

	                "UNION ALL " +

	                // Sub Menus
	                "SELECT " +
	                "CAST(dsm.sub_menu_id AS VARCHAR(20)) AS dashboard_id, " +
	                "dsm.sub_menu_name AS dashboard_name, " +
	                "dm.menu_name AS parent_name, " +
	                "CAST(dm.menu_id AS VARCHAR(20)) AS parent_id, " +
	                "CASE WHEN dsm.status THEN 'Active' ELSE 'Inactive' END AS status, " +
	                "dsm.priority AS \"order\", " +
	                "dsm.level_type, " +
	                "NULL AS user_roles, " +
	                "NULL AS user_types, " +
	                "NULL AS users " +
	                "FROM dashboard_sub_menu dsm " +
	                "JOIN dashboard_menu dm ON dm.menu_id = dsm.menu_id " +

	                ") combined WHERE 1=1 ";

	        List<Object> params = new ArrayList<>();

	        if (!StringUtils.isEmpty(obj.getParent_id())) {
	            qry += " AND (parent_name = ? OR dashboard_name = ?) ";
	            params.add(obj.getParent_id());
	            params.add(obj.getParent_id());
	        }

	        if (!StringUtils.isEmpty(obj.getStatus())) {
	            qry += " AND status = ? ";
	            params.add(obj.getStatus());
	        }

	        qry += " ORDER BY \"order\" ASC";

	        System.out.println(qry);
	        System.out.println(params);

	        objsList = jdbcTemplate.query(
	                qry,
	                params.toArray(),
	                new BeanPropertyRowMapper<>(TrainingType.class)
	        );

	    } catch (Exception e) {
	        e.printStackTrace();
	        throw new Exception(e);
	    }

	    return objsList;
	}

	@Override
	public List<TrainingType> getStatusFilterList(TrainingType obj) throws Exception {
	    List<TrainingType> objsList = null;
	    try {

	        String qry =
	            "SELECT DISTINCT " +
	            "CASE WHEN status = TRUE THEN 'Active' ELSE 'Inactive' END AS status " +
	            "FROM dashboard_menu " +
	            "UNION " +
	            "SELECT DISTINCT " +
	            "CASE WHEN status = TRUE THEN 'Active' ELSE 'Inactive' END AS status " +
	            "FROM dashboard_sub_menu " +
	            "ORDER BY status";

	        objsList = jdbcTemplate.query(
	                qry,
	                new BeanPropertyRowMapper<>(TrainingType.class));

	    } catch (Exception e) {
	        throw new Exception(e);
	    }
	    return objsList;
	}

	@Override
	public List<TrainingType> getParentFilterList(TrainingType obj) throws Exception {
	    List<TrainingType> objsList = null;
	    try {
	        // Remove has_sub_menu = 1 — show ALL dashboard_menu items
	    	String qry =
	    		    "SELECT DISTINCT " +
	    		    "menu_name AS parent_name " +
	    		    "FROM dashboard_menu " +
	    		    "WHERE status = TRUE " +
	    		    "ORDER BY menu_name ASC"; 

	        objsList = jdbcTemplate.query(qry,
	                new BeanPropertyRowMapper<>(TrainingType.class));
	        System.out.println("Size = " + objsList.size());


	    } catch (Exception e) {
	        throw new Exception(e);
	    }
	    return objsList;
	}

	@Override
	public boolean addLeftMenu(TrainingType obj) throws Exception {
		boolean flag = false;
		Connection connection = null;
		PreparedStatement stmt = null;
		ResultSet rs = null;		
		try {
			connection = dataSource.getConnection();
			NamedParameterJdbcTemplate namedParamJdbcTemplate = new NamedParameterJdbcTemplate(dataSource);
			String insertQry = "INSERT INTO left_menu"
			        + "(dashboard_name,\"order\", parent_id,dashboard_url,status,source_field_name,show_left_menu) VALUES (?,?,?,?,?,?,?)";

			stmt = connection.prepareStatement(insertQry, Statement.RETURN_GENERATED_KEYS);
			stmt.setString(1, obj.getDashboard_name());
			stmt.setInt(
				    2,
				    (obj.getOrder() != null && !obj.getOrder().trim().isEmpty())
				        ? Integer.parseInt(obj.getOrder())
				        : 0
				);

				stmt.setInt(
				    3,
				    (obj.getParent_id() != null && !obj.getParent_id().trim().isEmpty())
				        ? Integer.parseInt(obj.getParent_id())
				        : 0
				);
			stmt.setString(4, obj.getDashboard_url());
			stmt.setString(5, obj.getStatus());
			stmt.setString(6, obj.getSource_field_name());
			stmt.setString(7, obj.getShow_left_menu());
			stmt.executeUpdate();			 
			 
			rs = stmt.getGeneratedKeys();
			String generatedKey = "0";
			if (rs.next()) {generatedKey = rs.getString(1);flag = true;}	
			
			if(flag==true)
			{
				if(!StringUtils.isEmpty(obj.getAccess_user_roles()) && obj.getAccess_user_roles().size() > 0 && !StringUtils.isEmpty(obj.getAccess_user_roles().get(0))) {
					String asccess_user_roles = obj.getAccess_user_roles().get(0);
					if(!StringUtils.isEmpty(asccess_user_roles) && asccess_user_roles.contains("~$~")) {
						asccess_user_roles = asccess_user_roles.replaceAll("[~$~]+" , ",");
				    }

					String[] user_role_access = asccess_user_roles.split(",");
					int user_role_access_count = user_role_access.length;
					SqlParameterSource[] source = new SqlParameterSource[user_role_access_count];
					String messageQry =
						    "INSERT INTO left_menu_access " +
						    "(dashboard_id, access_type, access_value) " +
						    "VALUES (CAST(:form_id AS INTEGER), :access_type, :access_value)";
					
					for (int j = 0; j < user_role_access_count; j++) {
						Form msgObj = new Form();
						msgObj.setForm_id(generatedKey);
						msgObj.setAccess_type("user_role");
						msgObj.setAccess_value(user_role_access[j]);
				        source[j] = new BeanPropertySqlParameterSource(msgObj);
				    }
					namedParamJdbcTemplate.batchUpdate(messageQry, source);
				}
				
				if(!StringUtils.isEmpty(obj.getAccess_user_types()) && obj.getAccess_user_types().size() > 0 && !StringUtils.isEmpty(obj.getAccess_user_types().get(0))) {
					String asccess_user_types = obj.getAccess_user_types().get(0);
					if(!StringUtils.isEmpty(asccess_user_types) && asccess_user_types.contains("~$~")) {
						asccess_user_types = asccess_user_types.replaceAll("[~$~]+" , ",");
				    }
					String[] user_type_access = asccess_user_types.split(",");
					int user_type_access_count = user_type_access.length;
					SqlParameterSource[] source = new SqlParameterSource[user_type_access_count];
					String messageQry =
						    "INSERT INTO left_menu_access " +
						    "(dashboard_id, access_type, access_value) " +
						    "VALUES (CAST(:form_id AS INTEGER), :access_type, :access_value)";
					
					
					for (int j = 0; j < user_type_access_count; j++) {
						Form msgObj = new Form();
						msgObj.setForm_id(generatedKey);
						msgObj.setAccess_type("user_type");
						msgObj.setAccess_value(user_type_access[j]);
				        source[j] = new BeanPropertySqlParameterSource(msgObj);
				    }
					namedParamJdbcTemplate.batchUpdate(messageQry, source);
				}
				
				if(!StringUtils.isEmpty(obj.getAccess_users()) && obj.getAccess_users().size() > 0 && !StringUtils.isEmpty(obj.getAccess_users().get(0))) {
					String asccess_users = obj.getAccess_users().get(0);
					if(!StringUtils.isEmpty(asccess_users) && asccess_users.contains("~$~")) {
						asccess_users = asccess_users.replaceAll("[~$~]+" , ",");
				    }
					String[] user_access = asccess_users.split(",");
					int user_access_count = user_access.length;
					SqlParameterSource[] source = new SqlParameterSource[user_access_count];
//					String messageQry = "INSERT INTO left_menu_access (dashboard_id,access_type,access_value)"
//							+ "VALUES" + "(:form_id,:access_type,:access_value)";
					
					String messageQry =
						    "INSERT INTO left_menu_access " +
						    "(dashboard_id, access_type, access_value) " +
						    "VALUES (CAST(:form_id AS INTEGER), :access_type, :access_value)";
					
					for (int j = 0; j < user_access_count; j++) {
						Form msgObj = new Form();
						msgObj.setForm_id(generatedKey);
						msgObj.setAccess_type("user");
						msgObj.setAccess_value(user_access[j]);
				        source[j] = new BeanPropertySqlParameterSource(msgObj);
				    }
					namedParamJdbcTemplate.batchUpdate(messageQry, source);
				}
				

				if (!StringUtils.isEmpty(obj.getArchive_date()) && obj.getArchive_date().length > 0
						&& !StringUtils.isEmpty(obj.getArchive_url()) && obj.getArchive_url().length > 0) {
					PreparedStatement insertStmt = null;
					String insert_qry = "INSERT into  left_menu_archive_details (dashboard_id, archive_date, archive_url, created_by_user_id_fk, created_date) " + "VALUES (?,?,?,?,CURRENT_TIMESTAMP)";
					insertStmt = connection.prepareStatement(insert_qry, Statement.RETURN_GENERATED_KEYS);

					for (int i = 0; i < obj.getArchive_url().length; i++) 
					{
						int p = 1;
						if (!StringUtils.isEmpty(obj.getArchive_date()[i]) && !StringUtils.isEmpty(obj.getArchive_url()[i])) 
						{
							
							insertStmt.setString(p++, generatedKey);
							String[] Prdate=obj.getArchive_date()[i].split("-");
							
							 String result =Prdate[2]+"-"+Prdate[1]+"-"+Prdate[0];
							
							insertStmt.setString(p++,(obj.getArchive_date().length > 0) ? result : null);
							insertStmt.setString(p++, (obj.getArchive_url().length > 0) ? obj.getArchive_url()[i] : null);
							insertStmt.setString(p++, obj.getCreated_by_user_id_fk());
							insertStmt.addBatch();
							int[] count = insertStmt.executeBatch();
						}
					}
				}
				
				
			}
				
			
		}catch(Exception e){ 
			e.printStackTrace();
			throw new Exception(e);
		}
		return flag;
	}

	@Override
	public boolean updateLeftMenu(TrainingType obj) throws Exception {
		boolean flag = false;
		int count = 0;
		Connection connection = null;
		try {
			NamedParameterJdbcTemplate namedParamJdbcTemplate = new NamedParameterJdbcTemplate(dataSource);
			connection = dataSource.getConnection();			
			List<TrainingType> tablesList = getTablesList(obj);
			List<TrainingType> list = getDataDetails(obj);
			obj.setdList(list);

//			String disableQry = "Alter Table left_menu\r\n" + 
//					"    NOCHECK Constraint All";
			BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(obj);		 
//			namedParamJdbcTemplate.update(disableQry, paramSource);	
			System.out.println("Status from UI = [" + obj.getStatus() + "]");
			System.out.println("Status class = " + obj.getStatus().getClass().getName());
			
			String updatereferenceTableQry =
				    "UPDATE left_menu SET " +
				    "dashboard_name = :value_new, " +
				    "\"order\" = CAST(:order AS INTEGER), " +
				    "parent_id = CAST(:parent_id AS INTEGER), " +
				    "dashboard_url = :dashboard_url, " +
				    "status = :status, " +
				    "source_field_name = :source_field_name " +
				    "WHERE dashboard_id = CAST(:dashboard_id AS INTEGER)";
			paramSource = new BeanPropertySqlParameterSource(obj);		
			System.out.println("===== UPDATE PARAMETERS =====");
			System.out.println("dashboard_id      = " + obj.getDashboard_id());
			System.out.println("value_new         = " + obj.getValue_new());
			System.out.println("dashboard_url     = " + obj.getDashboard_url());
			System.out.println("order             = " + obj.getOrder());
			System.out.println("parent_id         = " + obj.getParent_id());
			System.out.println("status            = " + obj.getStatus());
			System.out.println("source_field_name = " + obj.getSource_field_name());
			System.out.println("=============================");
			
			count = namedParamJdbcTemplate.update(updatereferenceTableQry, paramSource);	
			System.out.println("Update Count = " + count);
			for (TrainingType bObj : obj.getdList()) {
				
				String updateTableQry = "UPDATE "+bObj.getTable_name()+" SET "+bObj.getColumn_name()+" =:value_new WHERE "+bObj.getColumn_name()+"= :value_old " ;
				
				 paramSource = new BeanPropertySqlParameterSource(obj);		 
				 namedParamJdbcTemplate.update(updateTableQry, paramSource);	
			}
//			String  enableQry =	"Alter Table left_menu\r\n" + 
//					"    CHECK Constraint ALL";
			paramSource = new BeanPropertySqlParameterSource(obj);	
//			namedParamJdbcTemplate.update(enableQry, paramSource);
			if(count > 0) 
			{
				flag = true;
				String deleteQry ="delete from left_menu_access WHERE dashboard_id = CAST(:dashboard_id AS INTEGER) ";
				paramSource = new BeanPropertySqlParameterSource(obj);		 
				count = namedParamJdbcTemplate.update(deleteQry, paramSource);
				
				if(!StringUtils.isEmpty(obj.getAccess_user_roles()) && obj.getAccess_user_roles().size() > 0 && !StringUtils.isEmpty(obj.getAccess_user_roles().get(0))) {
					String asccess_user_roles = obj.getAccess_user_roles().get(0);
					if(!StringUtils.isEmpty(asccess_user_roles) && asccess_user_roles.contains("~$~")) {
						asccess_user_roles = asccess_user_roles.replaceAll("[~$~]+" , ",");
				    }

					String[] user_role_access = asccess_user_roles.split(",");
					int user_role_access_count = user_role_access.length;
					SqlParameterSource[] source = new SqlParameterSource[user_role_access_count];
					String messageQry =
						    "INSERT INTO left_menu_access (dashboard_id, access_type, access_value) " +
						    "VALUES (CAST(:form_id AS INTEGER), :access_type, :access_value)";
					for (int j = 0; j < user_role_access_count; j++) {
						Form msgObj = new Form();
						msgObj.setForm_id(obj.getDashboard_id());
						msgObj.setAccess_type("user_role");
						msgObj.setAccess_value(user_role_access[j]);
				        source[j] = new BeanPropertySqlParameterSource(msgObj);
				    }
					namedParamJdbcTemplate.batchUpdate(messageQry, source);
				}
				
				if(!StringUtils.isEmpty(obj.getAccess_user_types()) && obj.getAccess_user_types().size() > 0 && !StringUtils.isEmpty(obj.getAccess_user_types().get(0))) {
					String asccess_user_types = obj.getAccess_user_types().get(0);
					if(!StringUtils.isEmpty(asccess_user_types) && asccess_user_types.contains("~$~")) {
						asccess_user_types = asccess_user_types.replaceAll("[~$~]+" , ",");
				    }
					String[] user_type_access = asccess_user_types.split(",");
					int user_type_access_count = user_type_access.length;
					SqlParameterSource[] source = new SqlParameterSource[user_type_access_count];
					String messageQry =
						    "INSERT INTO left_menu_access (dashboard_id, access_type, access_value) " +
						    "VALUES (CAST(:form_id AS INTEGER), :access_type, :access_value)";
					for (int j = 0; j < user_type_access_count; j++) {
						Form msgObj = new Form();
						msgObj.setForm_id(obj.getDashboard_id());
						msgObj.setAccess_type("user_type");
						msgObj.setAccess_value(user_type_access[j]);
				        source[j] = new BeanPropertySqlParameterSource(msgObj);
				    }
					namedParamJdbcTemplate.batchUpdate(messageQry, source);
				}
				
				if(!StringUtils.isEmpty(obj.getAccess_users()) && obj.getAccess_users().size() > 0 && !StringUtils.isEmpty(obj.getAccess_users().get(0))) {
					String asccess_users = obj.getAccess_users().get(0);
					if(!StringUtils.isEmpty(asccess_users) && asccess_users.contains("~$~")) {
						asccess_users = asccess_users.replaceAll("[~$~]+" , ",");
				    }
					String[] user_access = asccess_users.split(",");
					int user_access_count = user_access.length;
					SqlParameterSource[] source = new SqlParameterSource[user_access_count];
					String messageQry =
						    "INSERT INTO left_menu_access (dashboard_id, access_type, access_value) " +
						    "VALUES (CAST(:form_id AS INTEGER), :access_type, :access_value)";
					for (int j = 0; j < user_access_count; j++) {
						Form msgObj = new Form();
						msgObj.setForm_id(obj.getDashboard_id());
						msgObj.setAccess_type("user");
						msgObj.setAccess_value(user_access[j]);
				        source[j] = new BeanPropertySqlParameterSource(msgObj);
				    }
					namedParamJdbcTemplate.batchUpdate(messageQry, source);
				}

				if (!StringUtils.isEmpty(obj.getArchive_date()) && obj.getArchive_date().length > 0
						&& !StringUtils.isEmpty(obj.getArchive_url()) && obj.getArchive_url().length > 0) {
					
					String deletearchiveQry ="delete from left_menu_archive_details where dashboard_id = :dashboard_id ";
					paramSource = new BeanPropertySqlParameterSource(obj);		 
					count = namedParamJdbcTemplate.update(deletearchiveQry, paramSource);					
					
					PreparedStatement insertStmt = null;
					String insert_qry = "INSERT into  left_menu_archive_details (dashboard_id, archive_date, archive_url, modified_by, modified_date) " + "VALUES (?,?,?,?,CURRENT_TIMESTAMP)";
					insertStmt = connection.prepareStatement(insert_qry, Statement.RETURN_GENERATED_KEYS);

					for (int i = 0; i < obj.getArchive_url().length; i++) 
					{
						int p = 1;
						if (!StringUtils.isEmpty(obj.getArchive_date()[i]) && !StringUtils.isEmpty(obj.getArchive_url()[i])) 
						{
							
							insertStmt.setString(p++, obj.getDashboard_id());
							String[] Prdate=obj.getArchive_date()[i].split("-");
							
							 String result =Prdate[2]+"-"+Prdate[1]+"-"+Prdate[0];
							
							insertStmt.setString(p++,(obj.getArchive_date().length > 0) ? result : null);
							insertStmt.setString(p++, (obj.getArchive_url().length > 0) ? obj.getArchive_url()[i] : null);
							insertStmt.setString(p++, obj.getCreated_by_user_id_fk());
							insertStmt.addBatch();
							int[] count1 = insertStmt.executeBatch();
						}
					}
				}
				
			}
			
		}catch (Exception e) {

		    System.out.println("========== updateLeftMenu ERROR ==========");
		    System.out.println("Dashboard Id   : " + obj.getDashboard_id());
		    System.out.println("Dashboard Name : " + obj.getDashboard_name());
		    System.out.println("Order          : " + obj.getOrder());
		    System.out.println("Parent Id      : " + obj.getParent_id());
		    System.out.println("Dashboard URL  : " + obj.getDashboard_url());
		    System.out.println("Status         : " + obj.getStatus());
		    System.out.println("Source Field   : " + obj.getSource_field_name());

		    Throwable cause = e;
		    while (cause != null) {
		        System.out.println("Exception : " + cause.getClass().getName());
		        System.out.println("Message   : " + cause.getMessage());
		        cause = cause.getCause();
		    }

		    e.printStackTrace();

		    throw e;
		}
		return flag;
	}

	@Override
	public boolean deleteLeftMenu(TrainingType obj) throws Exception {
		boolean flag = false;
		int count = 0;
		try {
	        System.out.println("Dashboard Id = " + obj.getDashboard_id());

			NamedParameterJdbcTemplate namedParamJdbcTemplate = new NamedParameterJdbcTemplate(dataSource);

			String deleteQry ="DELETE FROM left_menu WHERE dashboard_id = CAST(:dashboard_id AS INTEGER)";
			BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(obj);		 
			 count = namedParamJdbcTemplate.update(deleteQry, paramSource);
		        System.out.println("Delete Count = " + count);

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
	                "table_name AS table_name, " +
	                "column_name AS column_name, " +
	                "table_name AS referenced_table_name, " +
	                "'' AS constraint_name, " +
	                "column_name AS referenced_column_name " +
	                "FROM information_schema.columns " +
	                "WHERE table_schema='public' " +
	                "AND table_name='left_menu'";

	        tablesList = jdbcTemplate.query(
	                qry,
	                new BeanPropertyRowMapper<>(TrainingType.class)
	        );

	    } catch (Exception e) {
	        e.printStackTrace();
	        throw new Exception(e);
	    }
	    return tablesList;
	}


	private List<TrainingType> getDataDetails(TrainingType obj) throws Exception {

	    List<TrainingType> list = null;

	    try {

	        String qry =
	                "SELECT DISTINCT " +
	                "tc.table_name AS table_name, " +
	                "kcu.column_name AS column_name, " +
	                "tc.constraint_name AS constraint_name, " +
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
	                "AND ccu.table_name = 'left_menu' " +
	                "ORDER BY tc.table_name";

	        System.out.println("Query = " + qry);

	        list = jdbcTemplate.query(
	                qry,
	                new BeanPropertyRowMapper<>(TrainingType.class));

	        System.out.println("DataDetails Size = " + list.size());

	        for (TrainingType t : list) {
	            System.out.println(
	                    t.getTable_name() + " | " +
	                    t.getColumn_name() + " | " +
	                    t.getConstraint_name());
	        }

	    } catch (Exception e) {
	        e.printStackTrace();
	        throw e;
	    }

	    return list;
	}

	@Override
	public List<TrainingType> getParentList() throws Exception {
	    List<TrainingType> list = null;
	    try {
	        String qry =
	            "SELECT dashboard_id, dashboard_name " +
	            "FROM left_menu " +
	            "WHERE parent_id = ? " +
	            "AND show_left_menu = ? " +
	            "GROUP BY dashboard_id, dashboard_name";

	        list = jdbcTemplate.query(
	            qry,
	            new Object[]{0, "Yes"},
	            new BeanPropertyRowMapper<>(TrainingType.class)
	        );

	    } catch (Exception e) {
	        e.printStackTrace();
	        throw new Exception(e);
	    }
	    return list;
	}
	@Override
	public List<TrainingType> getStatusList() throws Exception {
		List<TrainingType> list = null;
		try {
			String qry = "SELECT status from  left_menu group by status";
			 list = jdbcTemplate.query( qry, new BeanPropertyRowMapper<TrainingType>(TrainingType.class));		
		}catch(Exception e){ 
			e.printStackTrace();
			throw new Exception(e);
		}
		return list;
	}
	
	
	
	// GET filters
	@Override
	public List<TrainingType> getLeftMenuFilters(String menuId, String subMenuId) throws Exception {

	    String qry =
	            "SELECT filter_id, dashboard_menu_id_fk, dashboard_sub_menu_id_fk, " +
	            "filter_label_name, query_for_filter_options, query_type " +
	            "FROM left_menu_filters " +
	            "WHERE status = 'Active' ";

	    List<Object> params = new ArrayList<>();

	    if (subMenuId != null && !subMenuId.trim().isEmpty()) {
	        qry += "AND dashboard_sub_menu_id_fk = ? ";
	        params.add(Integer.parseInt(subMenuId));
	    } else if (menuId != null && !menuId.trim().isEmpty()) {
	        qry += "AND dashboard_sub_menu_id_fk IS NULL ";
	        qry += "AND dashboard_menu_id_fk = ? ";
	        params.add(Integer.parseInt(menuId));
	    }

	    qry += "ORDER BY priority ASC";

	    System.out.println("Query = " + qry);
	    System.out.println("Params = " + params);

	    return jdbcTemplate.query(
	            qry,
	            params.toArray(),
	            new BeanPropertyRowMapper<>(TrainingType.class)
	    );
	}
	
	@Override
	public boolean saveLeftMenuFilters(List<TrainingType> filters, String userId) throws Exception {

	    if (filters == null || filters.isEmpty()) {
	        return false;
	    }

	    String menuId = filters.get(0).getDashboard_menu_id_fk();
	    String subMenuId = filters.get(0).getDashboard_sub_menu_id_fk();

	    String selectQry =
	            "SELECT filter_id FROM left_menu_filters " +
	            "WHERE status = 'Active' AND ( " +
	            " (dashboard_sub_menu_id_fk = ?) " +
	            " OR (dashboard_sub_menu_id_fk IS NULL AND dashboard_menu_id_fk = ?) " +
	            ")";

	    List<Integer> existingIds = jdbcTemplate.queryForList(
	            selectQry,
	            new Object[]{
	                    (subMenuId != null && !subMenuId.isEmpty()) ? Integer.parseInt(subMenuId) : null,
	                    (menuId != null && !menuId.isEmpty()) ? Integer.parseInt(menuId) : null
	            },
	            Integer.class
	    );

	    Set<Integer> incomingIds = new HashSet<>();

	    for (TrainingType f : filters) {

	        Integer filterId = f.getFilter_id();

	        if (filterId != null) {

	            incomingIds.add(filterId);

	            String updateQry =
	                    "UPDATE left_menu_filters SET " +
	                    "filter_label_name = ?, " +
	                    "query_for_filter_options = ?, " +
	                    "priority = CAST(? AS INTEGER), " +
	                    "status = ?, " +
	                    "query_type = ?, " +
	                    "dashboard_menu_id_fk = CAST(? AS INTEGER), " +
	                    "dashboard_sub_menu_id_fk = CAST(? AS INTEGER) " +
	                    "WHERE filter_id = ?";

	            jdbcTemplate.update(
	                    updateQry,
	                    f.getFilter_label_name(),
	                    f.getQuery_for_filter_options(),
	                    f.getPriority(),                  // String
	                    f.getStatus(),
	                    f.getQuery_type(),
	                    f.getDashboard_menu_id_fk(),      // String
	                    (f.getDashboard_sub_menu_id_fk() == null || f.getDashboard_sub_menu_id_fk().isEmpty())
	                            ? null
	                            : f.getDashboard_sub_menu_id_fk(),
	                    filterId
	            );

	        } else {

	            String insertQry =
	                    "INSERT INTO left_menu_filters " +
	                    "(dashboard_menu_id_fk, dashboard_sub_menu_id_fk, " +
	                    "filter_label_name, query_for_filter_options, " +
	                    "priority, status, query_type) " +
	                    "VALUES (CAST(? AS INTEGER), CAST(? AS INTEGER), ?, ?, CAST(? AS INTEGER), ?, ?)";

	            System.out.println("dashboard_menu_id_fk : " + f.getDashboard_menu_id_fk());
	            System.out.println("dashboard_sub_menu_id_fk : " + f.getDashboard_sub_menu_id_fk());
	            System.out.println("filter_label_name : " + f.getFilter_label_name());
	            System.out.println("query_for_filter_options : " + f.getQuery_for_filter_options());
	            System.out.println("priority : " + f.getPriority());
	            System.out.println("status : " + f.getStatus());
	            System.out.println("query_type : " + f.getQuery_type());

	            jdbcTemplate.update(
	                    insertQry,
	                    f.getDashboard_menu_id_fk(),      // String
	                    (f.getDashboard_sub_menu_id_fk() == null || f.getDashboard_sub_menu_id_fk().isEmpty())
	                            ? null
	                            : f.getDashboard_sub_menu_id_fk(),
	                    f.getFilter_label_name(),
	                    f.getQuery_for_filter_options(),
	                    f.getPriority(),                  // String
	                    f.getStatus(),
	                    f.getQuery_type()
	            );
	        }
	    }

	    for (Integer id : existingIds) {
	        if (!incomingIds.contains(id)) {
	            jdbcTemplate.update(
	                    "DELETE FROM left_menu_filters WHERE filter_id = ?",
	                    id
	            );
	        }
	    }

	    return true;
	}
}
