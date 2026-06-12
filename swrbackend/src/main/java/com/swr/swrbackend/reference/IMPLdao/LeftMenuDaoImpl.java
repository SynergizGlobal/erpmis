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
	            "SELECT * FROM (" +

	            // ── PARENT MENUS (dashboard_menu) ──
	            "  SELECT " +
	            "    CAST(dm.menu_id AS VARCHAR(20))  AS dashboard_id, " +
	            "    dm.menu_name                     AS dashboard_name, " +
	            "    NULL                             AS parent_name, " +
	            "    NULL                             AS parent_id, " +
	            "    CASE WHEN dm.status = 1 THEN 'Active' ELSE 'Inactive' END AS status, " +
	            "    dm.priority                      AS [order], " +
	            "    dm.level_type                    AS level_type, " +  // ✅ added
	            "    (SELECT STRING_AGG(access_value, ',') FROM dashboard_menu_access " +
	            "     WHERE menu_id = dm.menu_id AND access_type = 'user_role') AS user_roles, " +
	            "    (SELECT STRING_AGG(access_value, ',') FROM dashboard_menu_access " +
	            "     WHERE menu_id = dm.menu_id AND access_type = 'user_type') AS user_types, " +
	            "    (SELECT STRING_AGG(access_value, ',') FROM dashboard_menu_access " +
	            "     WHERE menu_id = dm.menu_id AND access_type = 'user') AS users " +
	            "  FROM dashboard_menu dm " +

	            "  UNION ALL " +

	            // ── SUB MENUS (dashboard_sub_menu) ──
	            "  SELECT " +
	            "    CAST(dsm.sub_menu_id AS VARCHAR(20)) AS dashboard_id, " +
	            "    dsm.sub_menu_name                    AS dashboard_name, " +
	            "    dm.menu_name                         AS parent_name, " +
	            "    CAST(dm.menu_id AS VARCHAR(20))      AS parent_id, " +
	            "    CASE WHEN dsm.status = 1 THEN 'Active' ELSE 'Inactive' END AS status, " +
	            "    dsm.priority                         AS [order], " +
	            "    dsm.level_type                       AS level_type, " +  // ✅ added
	            "    NULL AS user_roles, " +
	            "    NULL AS user_types, " +
	            "    NULL AS users " +
	            "  FROM dashboard_sub_menu dsm " +
	            "  JOIN dashboard_menu dm ON dm.menu_id = dsm.menu_id " +

	            ") AS combined WHERE 1=1 ";

	        List<Object> params = new ArrayList<>();

	        if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getParent_id())) {
	        	 qry += " AND (parent_name = ? OR dashboard_name = ?) ";
	        	    params.add(obj.getParent_id());  // matches sub menus
	        	    params.add(obj.getParent_id());  // frontend sends parent_name as value
	        }
	        if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStatus())) {
	            qry += " AND status = ? ";
	            params.add(obj.getStatus());
	        }

	        qry += " ORDER BY [order] ASC";

	        objsList = jdbcTemplate.query(qry, params.toArray(),
	                new BeanPropertyRowMapper<>(TrainingType.class));

	    } catch (Exception e) {
	        throw new Exception(e);
	    }
	    return objsList;
	}

	@Override
	public List<TrainingType> getStatusFilterList(TrainingType obj) throws Exception {
	    List<TrainingType> objsList = null;
	    try {
	        // Status is always 1/0 in both tables → return fixed Active/Inactive
	        String qry =
	            "SELECT DISTINCT " +
	            "  CASE WHEN status = 1 THEN 'Active' ELSE 'Inactive' END AS status " +
	            "FROM dashboard_menu " +
	            "UNION " +
	            "SELECT DISTINCT " +
	            "  CASE WHEN status = 1 THEN 'Active' ELSE 'Inactive' END AS status " +
	            "FROM dashboard_sub_menu " +
	            "ORDER BY status ASC";

	        objsList = jdbcTemplate.query(qry,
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
	    		    "       menu_name AS parent_name " +   // ← DISTINCT by name, remove id
	    		    "FROM dashboard_menu " +
	    		    "WHERE status = 1 " +
	    		    "ORDER BY menu_name ASC";     

	        objsList = jdbcTemplate.query(qry,
	                new BeanPropertyRowMapper<>(TrainingType.class));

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
			        + "(dashboard_name,[order], parent_id,dashboard_url,status,source_field_name,show_left_menu) VALUES (?,?,?,?,?,?,?)";

			stmt = connection.prepareStatement(insertQry, Statement.RETURN_GENERATED_KEYS);
			stmt.setString(1, obj.getDashboard_name());
			stmt.setString(2, obj.getOrder());
			stmt.setString(3, obj.getParent_id());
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
					String messageQry = "INSERT INTO left_menu_access (dashboard_id,access_type,access_value)"
							+ "VALUES" + "(:form_id,:access_type,:access_value)";
					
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
					String messageQry = "INSERT INTO left_menu_access (dashboard_id,access_type,access_value)"
							+ "VALUES" + "(:form_id,:access_type,:access_value)";
					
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
					String messageQry = "INSERT INTO left_menu_access (dashboard_id,access_type,access_value)"
							+ "VALUES" + "(:form_id,:access_type,:access_value)";
					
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

			String disableQry = "Alter Table left_menu\r\n" + 
					"    NOCHECK Constraint All";
			BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(obj);		 
			namedParamJdbcTemplate.update(disableQry, paramSource);	
			
			String  updatereferenceTableQry = "UPDATE left_menu SET dashboard_name= :value_new,[order]= :order,"
					+ "parent_id= :parent_id, dashboard_url= :dashboard_url, status= :status,source_field_name = :source_field_name WHERE dashboard_id= :dashboard_id " ;
			paramSource = new BeanPropertySqlParameterSource(obj);		 
			count = namedParamJdbcTemplate.update(updatereferenceTableQry, paramSource);	
			
			for (TrainingType bObj : obj.getdList()) {
				
				String updateTableQry = "UPDATE "+bObj.getTable_name()+" SET "+bObj.getColumn_name()+" =:value_new WHERE "+bObj.getColumn_name()+"= :value_old " ;
				
				 paramSource = new BeanPropertySqlParameterSource(obj);		 
				 namedParamJdbcTemplate.update(updateTableQry, paramSource);	
			}
			String  enableQry =	"Alter Table left_menu\r\n" + 
					"    CHECK Constraint ALL";
			paramSource = new BeanPropertySqlParameterSource(obj);	
			namedParamJdbcTemplate.update(enableQry, paramSource);
			if(count > 0) 
			{
				flag = true;
				String deleteQry ="delete from left_menu_access where dashboard_id = :dashboard_id ";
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
					String messageQry = "INSERT INTO left_menu_access (dashboard_id,access_type,access_value)"
							+ "VALUES" + "(:form_id,:access_type,:access_value)";
					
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
					String messageQry = "INSERT INTO left_menu_access (dashboard_id,access_type,access_value)"
							+ "VALUES" + "(:form_id,:access_type,:access_value)";
					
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
					String messageQry = "INSERT INTO left_menu_access (dashboard_id,access_type,access_value)"
							+ "VALUES" + "(:form_id,:access_type,:access_value)";
					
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
		}catch(Exception e){ 
			e.printStackTrace();
			throw new Exception(e);
		}
		return flag;
	}

	@Override
	public boolean deleteLeftMenu(TrainingType obj) throws Exception {
		boolean flag = false;
		int count = 0;
		try {
			NamedParameterJdbcTemplate namedParamJdbcTemplate = new NamedParameterJdbcTemplate(dataSource);

			String deleteQry ="DELETE FROM left_menu WHERE dashboard_id= :dashboard_id";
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
	
	
	private List<TrainingType> getTablesList(TrainingType obj) throws Exception {
		List<TrainingType> tablesList = null;
		try {
			String qry = "select distinct t.name as  tName,'' as CONSTRAINT_NAME,t.name as REFERENCED_TABLE_NAME,c.name as REFERENCED_COLUMN_NAME  \r\n" + 
					"from sys.schemas s \r\n" + 
					"inner join sys.tables t on s.schema_id=t.schema_id\r\n" + 
					"inner join sys.columns c on c.object_id=t.object_id \r\n" + 
					"where t.name='left_menu' and s.name='dbo'";
			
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
			String qry = "select distinct t.name as  tName,'' as CONSTRAINT_NAME,t.name as REFERENCED_TABLE_NAME,c.name as REFERENCED_COLUMN_NAME  \r\n" + 
					"from sys.schemas s \r\n" + 
					"inner join sys.tables t on s.schema_id=t.schema_id\r\n" + 
					"inner join sys.columns c on c.object_id=t.object_id \r\n" + 
					"where t.name='left_menu' and s.name='pmis'";
			
			 list = jdbcTemplate.query( qry, new BeanPropertyRowMapper<TrainingType>(TrainingType.class));		
		}catch(Exception e){ 
			e.printStackTrace();
			throw new Exception(e);
		}
		return list;
	}

	@Override
	public List<TrainingType> getParentList() throws Exception {
		List<TrainingType> list = null;
		try {
			String qry = "SELECT dashboard_id,dashboard_name from left_menu WHERE parent_id = ? and show_left_menu = ? GROUP BY dashboard_id,dashboard_name";
			 list = jdbcTemplate.query( qry,new Object[]{"0","Yes"}, new BeanPropertyRowMapper<TrainingType>(TrainingType.class));		
		}catch(Exception e){ 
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
	public List<TrainingType> getLeftMenuFilters(String menuId, String subMenuId) throws Exception {

	    String qry = "SELECT filter_id, dashboard_menu_id_fk, dashboard_sub_menu_id_fk, " +
	                 "filter_label_name, query_for_filter_options, query_type " +
	                 "FROM left_menu_filters " +
	                 "WHERE status = 'Active' " +
	                 "AND ( " +
	                 "   (dashboard_sub_menu_id_fk = ?) " +
	                 "   OR " +
	                 "   (? IS NULL AND dashboard_sub_menu_id_fk IS NULL AND dashboard_menu_id_fk = ?) " +
	                 ") " +
	                 "ORDER BY priority ASC";

	    return jdbcTemplate.query(qry,
	        new Object[]{
	            subMenuId != null && !subMenuId.isEmpty() ? Integer.parseInt(subMenuId) : null,
	            subMenuId != null && !subMenuId.isEmpty() ? Integer.parseInt(subMenuId) : null,
	            menuId != null && !menuId.isEmpty() ? Integer.parseInt(menuId) : null
	        },
	        new BeanPropertyRowMapper<>(TrainingType.class));
	}

	
	@Override
	public boolean saveLeftMenuFilters(List<TrainingType> filters, String userId) throws Exception {

	    if (filters == null || filters.isEmpty()) return false;

	    // 🔹 Get menu & submenu from first item
	    String menuId = filters.get(0).getDashboard_menu_id_fk();
	    String subMenuId = filters.get(0).getDashboard_sub_menu_id_fk();

	    // 🔹 STEP 1: Get existing filter IDs (based on menu/submenu)
	    String selectQry =
	        "SELECT filter_id FROM left_menu_filters " +
	        "WHERE status = 'Active' AND (" +
	        " (dashboard_sub_menu_id_fk = ?) " +
	        " OR " +
	        " (dashboard_sub_menu_id_fk IS NULL AND dashboard_menu_id_fk = ?) " +
	        ")";

	    List<Integer> existingIds = jdbcTemplate.queryForList(
	        selectQry,
	        new Object[]{
	            (subMenuId != null && !subMenuId.isEmpty()) ? Integer.parseInt(subMenuId) : null,
	            (menuId != null && !menuId.isEmpty()) ? Integer.parseInt(menuId) : null
	        },
	        Integer.class
	    );

	    // 🔹 STEP 2: Collect incoming IDs
	    Set<Integer> incomingIds = new HashSet<>();

	    for (TrainingType f : filters) {

	        Integer filterId = f.getFilter_id();

	        if (filterId != null) {
	            incomingIds.add(filterId);

	            // 🔹 UPDATE
	            String updateQry =
	                "UPDATE left_menu_filters SET " +
	                "filter_label_name = ?, " +
	                "query_for_filter_options = ?, " +
	                "priority = ?, " +
	                "status = ?, " +
	                "query_type = ?, " +
	                "dashboard_menu_id_fk = ?, " +
	                "dashboard_sub_menu_id_fk = ? " +
	                "WHERE filter_id = ?";

	            jdbcTemplate.update(
	                updateQry,
	                f.getFilter_label_name(),
	                f.getQuery_for_filter_options(),
	                f.getPriority(),
	                f.getStatus(),
	                f.getQuery_type(),
	                (f.getDashboard_menu_id_fk() != null && !f.getDashboard_menu_id_fk().isEmpty())
	                    ? Integer.parseInt(f.getDashboard_menu_id_fk()) : null,
	                (f.getDashboard_sub_menu_id_fk() != null && !f.getDashboard_sub_menu_id_fk().isEmpty())
	                    ? Integer.parseInt(f.getDashboard_sub_menu_id_fk()) : null,
	                filterId
	            );

	        } else {

	            // 🔹 INSERT
	            String insertQry =
	                "INSERT INTO left_menu_filters " +
	                "(dashboard_menu_id_fk, dashboard_sub_menu_id_fk, filter_label_name, " +
	                "query_for_filter_options, priority, status, query_type) " +
	                "VALUES (?, ?, ?, ?, ?, ?, ?)";

	            jdbcTemplate.update(
	                insertQry,
	                (f.getDashboard_menu_id_fk() != null && !f.getDashboard_menu_id_fk().isEmpty())
	                    ? Integer.parseInt(f.getDashboard_menu_id_fk()) : null,
	                (f.getDashboard_sub_menu_id_fk() != null && !f.getDashboard_sub_menu_id_fk().isEmpty())
	                    ? Integer.parseInt(f.getDashboard_sub_menu_id_fk()) : null,
	                f.getFilter_label_name(),
	                f.getQuery_for_filter_options(),
	                f.getPriority(),
	                f.getStatus(),
	                f.getQuery_type()
	            );
	        }
	    }

	    // 🔹 STEP 3: DELETE removed filters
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
