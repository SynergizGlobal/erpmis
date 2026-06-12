package com.swr.swrbackend.repo;

import java.sql.PreparedStatement;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.List;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.jdbc.core.namedparam.SqlParameterSource;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;
import org.springframework.util.StringUtils;

import com.swr.swrbackend.DTO.DashboardFilterDTO;
import com.swr.swrbackend.DTO.DashboardObj;

import lombok.RequiredArgsConstructor;

@Repository
@RequiredArgsConstructor
public class DashboardObjRepository implements IDashboardObjRepository{

	private final JdbcTemplate jdbcTemplate;
	
	private int parseDashboardId(Object idObj) {
        if (idObj == null) return 0;
        try {
            return Integer.parseInt(String.valueOf(idObj));
        } catch (NumberFormatException e) {
            return 0;
        }
    }
	
	 public void saveAccess(int dashboardId, String accessType, String accessValue) {
	        if (accessValue == null || accessValue.trim().isEmpty() || accessType == null) return;

	        // split on comma and trim each value
	        String[] parts = accessValue.split("\\s*,\\s*");
	        String insert = "INSERT INTO dashboard_access (dashboard_id_fk, access_type, access_value) VALUES (?, ?, ?)";

	        for (String val : parts) {
	            if (val == null || val.isBlank()) continue;
	            jdbcTemplate.update(insert, dashboardId, accessType, val);
	        }
	    }

	 public void saveAccess(String dashboardIdStr, String accessType, String accessValue) {
	        int id = parseDashboardId(dashboardIdStr);
	        if (id == 0) return;
	        saveAccess(id, accessType, accessValue);
	    }
	
	 private int generateNewDashboardId() {
	        Integer next = jdbcTemplate.queryForObject("SELECT ISNULL(MAX(dashboard_id), 0) + 1 FROM dashboard", Integer.class);
	        return next == null ? 1 : next;
	    }

	 
    @Override
    public List<DashboardObj> getDashboardNames() {

        String sql = """
            SELECT dashboard_id, dashboard_name
            FROM dashboard
            WHERE soft_delete_status_fk = 'Active'
            ORDER BY dashboard_name
        """;

        return jdbcTemplate.query(sql, (rs, row) -> {
            DashboardObj dto = new DashboardObj();
            dto.setDashboard_id(rs.getString("dashboard_id"));
            dto.setDashboard_name(rs.getString("dashboard_name"));
            return dto;
        });
    }
    
    
	    @Override
	    public List<DashboardObj> getDashboardList(DashboardFilterDTO f) {
	    	String sql = """
	    		    SELECT 
	    		        d.dashboard_id,
	    		        d.dashboard_name,
	    		        d.module_name_fk,
	    		        d1.dashboard_name AS folder,
	    		        d.soft_delete_status_fk,

	    		        ISNULL(STUFF((
	    		            SELECT DISTINCT ',' + a.access_value 
	    		            FROM dashboard_access a 
	    		            WHERE a.dashboard_id_fk = d.dashboard_id 
	    		              AND a.access_type = 'user_role'
	    		            FOR XML PATH('')),1,1,''), '-') AS user_role_access,

	    		        ISNULL(STUFF((
	    		            SELECT DISTINCT ',' + a.access_value 
	    		            FROM dashboard_access a 
	    		            WHERE a.dashboard_id_fk = d.dashboard_id
	    		              AND a.access_type = 'user_type'
	    		            FOR XML PATH('')),1,1,''), '-') AS user_type_access,

	    		        ISNULL(STUFF((
	    		            SELECT DISTINCT ',' + a.access_value 
	    		            FROM dashboard_access a 
	    		            WHERE a.dashboard_id_fk = d.dashboard_id
	    		              AND a.access_type = 'user'
	    		            FOR XML PATH('')),1,1,''), '-') AS user_access

	    		    FROM dashboard d
	    		    LEFT JOIN dashboard d1 ON d.parent_dashboard_id_sr_fk = d1.dashboard_id
	    		    WHERE 1 = 1
	    		""";
	
	        List<Object> params = new ArrayList<>();
	
	        if (f.getModule_name_fk() != null && !f.getModule_name_fk().isEmpty()) {
	            sql += " AND d.module_name_fk = ? ";
	            params.add(f.getModule_name_fk());
	        }
	
	        if (f.getDashboard_type_fk() != null && !f.getDashboard_type_fk().isEmpty()) {
	            sql += " AND d.dashboard_type_fk = ? ";
	            params.add(f.getDashboard_type_fk());
	        }
	
	        if (f.getSoft_delete_status_fk() != null && !f.getSoft_delete_status_fk().isEmpty()) {
	            sql += " AND d.soft_delete_status_fk = ? ";
	            params.add(f.getSoft_delete_status_fk());
	        }
	
	        sql += " ORDER BY d.dashboard_name";
	
	        return jdbcTemplate.query(sql, params.toArray(), (rs, rowNum) -> {
	            DashboardObj dto = new DashboardObj();
	            dto.setDashboard_id(rs.getString("dashboard_id"));
	            dto.setDashboard_name(rs.getString("dashboard_name"));
	            dto.setModule_name_fk(rs.getString("module_name_fk"));
	            dto.setFolder(rs.getString("folder"));
	            dto.setSoft_delete_status_fk(rs.getString("soft_delete_status_fk"));
	
	            dto.setUser_role_access(rs.getString("user_role_access"));
	            dto.setUser_type_access(rs.getString("user_type_access"));
	            dto.setUser_access(rs.getString("user_access"));
	
	            return dto;
	        });
	    }

	    
	    public DashboardObj getDashboardById(String id) {

	        String sql = """
	            SELECT
	                d.dashboard_id,
	                d.dashboard_name,
	                d.module_name_fk,
	                d.dashboard_type_fk,
	                d.priority,
	                d.mobile_view,
	                d.soft_delete_status_fk,
	                d1.dashboard_name AS folder,
	                d.parent_dashboard_id_sr_fk,

	                (SELECT STRING_AGG(access_value, ',')
	                 FROM dashboard_access
	                 WHERE dashboard_id_fk = d.dashboard_id
	                   AND access_type = 'user_role') AS user_role_access,

	                (SELECT STRING_AGG(access_value, ',')
	                 FROM dashboard_access
	                 WHERE dashboard_id_fk = d.dashboard_id
	                   AND access_type = 'user_type') AS user_type_access,

	                (SELECT STRING_AGG(access_value, ',')
	                 FROM dashboard_access
	                 WHERE dashboard_id_fk = d.dashboard_id
	                   AND access_type = 'user') AS user_access
	            FROM dashboard d
	            LEFT JOIN dashboard d1 ON d.parent_dashboard_id_sr_fk = d1.dashboard_id
	            WHERE d.dashboard_id = ?
	        """;

	        return jdbcTemplate.queryForObject(sql, (rs, rowNum) -> {
	            DashboardObj dto = new DashboardObj();
	            dto.setDashboard_id(rs.getString("dashboard_id"));
	            dto.setDashboard_name(rs.getString("dashboard_name"));
	            dto.setModule_name_fk(rs.getString("module_name_fk"));
	            dto.setDashboard_type_fk(rs.getString("dashboard_type_fk"));
	            dto.setPriority(rs.getString("priority"));
	            dto.setMobile_view(rs.getString("mobile_view"));
	            dto.setSoft_delete_status_fk(rs.getString("soft_delete_status_fk"));
	            dto.setFolder(rs.getString("folder"));
	            dto.setParent_dashboard_id_sr_fk(rs.getString("parent_dashboard_id_sr_fk"));

	            dto.setUser_role_access(rs.getString("user_role_access"));
	            dto.setUser_type_access(rs.getString("user_type_access"));
	            dto.setUser_access(rs.getString("user_access"));
	            return dto;
	        }, id);
	    }
	    
	 // ---------- saveDashboard ---------
	    public int saveDashboard(DashboardObj dto) throws Exception {
	    	
	    	int newId = generateNewDashboardId();
	    	
	    	Integer parentId = dto.getParent_dashboard_id_sr_fk() != null
	    	        ? Integer.parseInt(dto.getParent_dashboard_id_sr_fk())
	    	        : newId;


	        String dashUrl = "/overview-dashboard/" + newId;

	        String sql = """
	        	    INSERT INTO dashboard (
	        	        dashboard_id,
	        	        dashboard_name,
	        	        project_id_fk,
	        	        contract_id_fk,
	        	        module_name_fk,
	        	        parent_dashboard_id_sr_fk,
	        	        dashboard_url,
	        	        mobile_view,
	        	        dashboard_type_fk,
	        	        priority,
	        	        icon_path,
	        	        published_by_user_id_fk,
	        	        published_on,
	        	        modified_by_user_id_fk,
	        	        modified_on,
	        	        soft_delete_status_fk
	        	    )
	        	    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, GETDATE(), NULL, NULL, ?)
	        	""";

	        	jdbcTemplate.update(sql,
	        	    newId,
	        	    dto.getDashboard_name(),
	        	    dto.getProject_id_fk(),
	        	    dto.getContract_id_fk(),
	        	    dto.getModule_name_fk(),
	        	    parentId,
	        	    dashUrl,
	        	    dto.getMobile_view(),
	        	    dto.getDashboard_type_fk(),
	        	    dto.getPriority(),
	        	    dto.getIcon_path(),
	        	    dto.getPublished_by_user_id_fk(),   // THIS WORKS NOW  
	        	    dto.getSoft_delete_status_fk()
	        	);

	        saveAccess(newId, "user_role", dto.getUser_role_access());
	        saveAccess(newId, "user_type", dto.getUser_type_access());
	        saveAccess(newId, "user", dto.getUser_access());

	        return newId;
	    }


	    // ---------- updateDashboard
	    public void updateDashboard(DashboardObj dto) throws Exception {
	    	
	    	Integer parentId = dto.getParent_dashboard_id_sr_fk() != null
	    	        ? Integer.parseInt(dto.getParent_dashboard_id_sr_fk())
	    	        : Integer.parseInt(dto.getDashboard_id());

	    	String sql = """
	    		    UPDATE dashboard
	    		    SET 
	    		        dashboard_name = ?,
	    		        project_id_fk = ?,
	    		        contract_id_fk = ?,
	    		        module_name_fk = ?,
	    		        parent_dashboard_id_sr_fk = ?,
	    		        mobile_view = ?,
	    		        dashboard_type_fk = ?,
	    		        priority = ?,
	    		        icon_path = ?,
	    		        modified_by_user_id_fk = ?, 
	    		        modified_on = GETDATE(),
	    		        soft_delete_status_fk = ?
	    		    WHERE dashboard_id = ?
	    		""";

	    		jdbcTemplate.update(sql,
	    		    dto.getDashboard_name(),
	    		    dto.getProject_id_fk(),
	    		    dto.getContract_id_fk(),
	    		    dto.getModule_name_fk(),
	    		    parentId,
	    		    dto.getMobile_view(),
	    		    dto.getDashboard_type_fk(),
	    		    dto.getPriority(),
	    		    dto.getIcon_path(),
	    		    dto.getModified_by_user_id_fk(),  // NOW CORRECT
	    		    dto.getSoft_delete_status_fk(),
	    		    Integer.parseInt(dto.getDashboard_id())
	    		);

	        jdbcTemplate.update("DELETE FROM dashboard_access WHERE dashboard_id_fk = ?", dto.getDashboard_id());

	        // Save updated access
	        saveAccess(Integer.parseInt(dto.getDashboard_id()), "user_role", dto.getUser_role_access());
	        saveAccess(Integer.parseInt(dto.getDashboard_id()), "user_type", dto.getUser_type_access());
	        saveAccess(Integer.parseInt(dto.getDashboard_id()), "user", dto.getUser_access());
	    }

	    public List<DashboardObj> findAllMenus() {

	        String sql = """
	            SELECT 
	                m.menu_id AS dashboard_id,
	                m.menu_name,
	                m.url,
	                m.has_sub_menu,
	                m.level_type,
	                m.priority,
	                m.status,
	                NULL AS sub_menu_id,
	                NULL AS sub_menu_name,
	                'PARENT' AS is_parent,
	                NULL AS parent_menu_id
	            FROM dashboard_menu m

	            UNION ALL

	            SELECT 
	                s.sub_menu_id AS dashboard_id,
	                s.sub_menu_name AS menu_name,
	                s.url,
	                0 AS has_sub_menu,
	                s.level_type,
	                s.priority,
	                s.status,
	                s.sub_menu_id,
	                s.sub_menu_name,
	                'SUBMENU' AS is_parent,
	                s.menu_id AS parent_menu_id
	            FROM dashboard_sub_menu s
	            JOIN dashboard_menu m ON s.menu_id = m.menu_id

	            ORDER BY level_type, dashboard_id, priority
	        """;

	        return jdbcTemplate.query(sql, (rs, rowNum) -> DashboardObj.builder()
	            .dashboard_id(rs.getString("dashboard_id"))        // unique for parent/submenu
	            .menu_name(rs.getString("menu_name"))
	            .url(rs.getString("url"))
	            .level_type(rs.getString("level_type"))
	            .priority(rs.getString("priority"))
	            .status(rs.getString("status"))
	            .is_parent(rs.getString("is_parent"))
	            .parent_menu_id(rs.getString("parent_menu_id"))    // null for parent, menu_id for submenu
	            .parent_name(rs.getString("is_parent").equals("SUBMENU") ? rs.getString("menu_name") : null)
	            .build()
	        );
	    }
	    
	 // ✅ NEW — simple separate query just for access data
	    public DashboardObj getMenuAccessById(String menuId) {
	        String sql = """
	            SELECT 
	                menu_id,
	                (SELECT STRING_AGG(access_value, ',') 
	                 FROM dashboard_menu_access 
	                 WHERE menu_id = ? AND access_type = 'user_role') AS user_role_access,
	                (SELECT STRING_AGG(access_value, ',') 
	                 FROM dashboard_menu_access 
	                 WHERE menu_id = ? AND access_type = 'user_type') AS user_type_access,
	                (SELECT STRING_AGG(access_value, ',') 
	                 FROM dashboard_menu_access 
	                 WHERE menu_id = ? AND access_type = 'user') AS user_access
	            FROM dashboard_menu 
	            WHERE menu_id = ?
	        """;

	        return jdbcTemplate.queryForObject(sql,
	            new Object[]{menuId, menuId, menuId, menuId},
	            (rs, rowNum) -> DashboardObj.builder()
	                .menu_id(rs.getString("menu_id"))
	                .user_role_access(rs.getString("user_role_access"))
	                .user_type_access(rs.getString("user_type_access"))
	                .user_access(rs.getString("user_access"))
	                .build()
	        );
	    }
	    
	 // ✅ NEW — mirrors updateAccessForm() pattern from FormAccessRepository
	    public void saveMenuAccess(int menuId, DashboardObj dto) {
	        
	        NamedParameterJdbcTemplate namedParamJdbcTemplate = 
	            new NamedParameterJdbcTemplate(jdbcTemplate.getDataSource());

	        // Step 1: Delete old access — same as FormAccessRepository
	        String deleteQry = "DELETE FROM dashboard_menu_access WHERE menu_id = :menu_id";
	        MapSqlParameterSource deleteParams = new MapSqlParameterSource();
	        deleteParams.addValue("menu_id", menuId);
	        namedParamJdbcTemplate.update(deleteQry, deleteParams);

	        String insertQry = "INSERT INTO dashboard_menu_access (menu_id, access_type, access_value) "
	                         + "VALUES (:menu_id, :access_type, :access_value)";

	        // Step 2: Insert user_role_access — same as FormAccessRepository
	        if (!StringUtils.isEmpty(dto.getUser_role_access())) {
	            String[] userRoles = dto.getUser_role_access().split(",");
	            SqlParameterSource[] source = new SqlParameterSource[userRoles.length];

	            for (int i = 0; i < userRoles.length; i++) {
	                MapSqlParameterSource params = new MapSqlParameterSource();
	                params.addValue("menu_id",      menuId);
	                params.addValue("access_type",  "user_role");
	                params.addValue("access_value", userRoles[i].trim());
	                source[i] = params;
	            }
	            namedParamJdbcTemplate.batchUpdate(insertQry, source);
	        }

	        // Step 3: Insert user_type_access — same as FormAccessRepository
	        if (!StringUtils.isEmpty(dto.getUser_type_access())) {
	            String[] userTypes = dto.getUser_type_access().split(",");
	            SqlParameterSource[] source = new SqlParameterSource[userTypes.length];

	            for (int i = 0; i < userTypes.length; i++) {
	                MapSqlParameterSource params = new MapSqlParameterSource();
	                params.addValue("menu_id",      menuId);
	                params.addValue("access_type",  "user_type");
	                params.addValue("access_value", userTypes[i].trim());
	                source[i] = params;
	            }
	            namedParamJdbcTemplate.batchUpdate(insertQry, source);
	        }

	        // Step 4: Insert user_access — same as FormAccessRepository
	        if (!StringUtils.isEmpty(dto.getUser_access())) {
	            String[] users = dto.getUser_access().split(",");
	            SqlParameterSource[] source = new SqlParameterSource[users.length];

	            for (int i = 0; i < users.length; i++) {
	                MapSqlParameterSource params = new MapSqlParameterSource();
	                params.addValue("menu_id",      menuId);
	                params.addValue("access_type",  "user");
	                params.addValue("access_value", users[i].trim());
	                source[i] = params;
	            }
	            namedParamJdbcTemplate.batchUpdate(insertQry, source);
	        }
	    }

		public List<DashboardObj> findParentMenus(String levelType) {

		    String sql = """
		        SELECT 
		            menu_id,
		            menu_name
		        FROM dashboard_menu
		        WHERE level_type = ?
		        AND status = 1
		        ORDER BY priority
		    """;

		    return jdbcTemplate.query(sql, new Object[]{levelType}, (rs, rowNum) ->
		        DashboardObj.builder()
		            .dashboard_id(rs.getString("menu_id"))
		            .menu_name(rs.getString("menu_name"))
		            .build()
		    );
		}

		public int updateDashboardMenu(DashboardObj dto) {
		    int result = 0;

		    if ("PARENT".equals(dto.getIs_parent()) || "1".equals(dto.getIs_parent())) {
		        String sql = """
		            UPDATE dashboard_menu
		            SET menu_name = ?, url = ?, level_type = ?, priority = ?, status = ?
		            WHERE menu_id = ?
		        """;
		        result = jdbcTemplate.update(sql,
		            dto.getMenu_name(),
		            dto.getUrl(),
		            dto.getLevel_type(),
		            dto.getPriority(),
		            dto.getStatus(),
		            dto.getDashboard_id()
		        );
		    } else {
		        String sql = """
		            UPDATE dashboard_sub_menu
		            SET sub_menu_name = ?, url = ?, level_type = ?, priority = ?, status = ?, menu_id = ?
		            WHERE sub_menu_id = ?
		        """;
		        result = jdbcTemplate.update(sql,
		            dto.getMenu_name(),
		            dto.getUrl(),
		            dto.getLevel_type(),
		            dto.getPriority(),
		            dto.getStatus(),
		            dto.getParent_menu_id(),
		            dto.getDashboard_id()
		        );
		    }

		    // ✅ NEW — save access (delete + insert) same as FormAccessRepository
		    saveMenuAccess(Integer.parseInt(dto.getDashboard_id()), dto);

		    return result;
		}
	    
	 // ✅ CHANGED — return int so service can pass to saveMenuAccess
	    public int insertParentMenu(DashboardObj dto) {
	        KeyHolder keyHolder = new GeneratedKeyHolder();

	        String sql = """
	            INSERT INTO dashboard_menu
	            (menu_name, url, level_type, priority, status)
	            VALUES (?, ?, ?, ?, ?)
	        """;

	        jdbcTemplate.update(connection -> {
	            PreparedStatement ps = connection.prepareStatement(
	                sql, Statement.RETURN_GENERATED_KEYS
	            );
	            ps.setString(1, dto.getMenu_name());
	            ps.setString(2, dto.getUrl());
	            ps.setString(3, dto.getLevel_type());
	            ps.setString(4, dto.getPriority());
	            ps.setString(5, dto.getStatus());
	            return ps;
	        }, keyHolder);

	        return keyHolder.getKey().intValue();
	    }

	    // ✅ Insert a sub menu
	 // ✅ CHANGED — return int so service can pass to saveMenuAccess
	    public int insertSubMenu(DashboardObj dto) {
	        if (dto.getParent_menu_id() == null) {
	            throw new IllegalArgumentException("Parent menu ID required for submenu");
	        }

	        KeyHolder keyHolder = new GeneratedKeyHolder();

	        String sql = """
	            INSERT INTO dashboard_sub_menu
	            (menu_id, sub_menu_name, url, level_type, priority, status)
	            VALUES (?, ?, ?, ?, ?, ?)
	        """;

	        jdbcTemplate.update(connection -> {
	            PreparedStatement ps = connection.prepareStatement(
	                sql, Statement.RETURN_GENERATED_KEYS
	            );
	            ps.setString(1, dto.getParent_menu_id());
	            ps.setString(2, dto.getMenu_name());
	            ps.setString(3, dto.getUrl());
	            ps.setString(4, dto.getLevel_type());
	            ps.setString(5, dto.getPriority());
	            ps.setString(6, dto.getStatus());
	            return ps;
	        }, keyHolder);

	        return keyHolder.getKey().intValue();
	    }

	    
	    public List<DashboardObj> findMenusByUser(
	    	    String userRole, String userType, String userId
	    	) {
	    	    String sql = """
	    	        SELECT 
	    	            m.menu_id,
	    	            m.menu_name,
	    	            m.url,
	    	            m.level_type,
	    	            CAST(m.priority AS NVARCHAR) AS priority,
	    	            CAST(m.status AS NVARCHAR)   AS status
	    	        FROM dashboard_menu m
	    	        WHERE m.status = 1
	    	        AND EXISTS (
	    	            SELECT 1 FROM dashboard_menu_access a
	    	            WHERE a.menu_id = m.menu_id
	    	            AND (
	    	                (a.access_type = 'user_role' AND a.access_value = ?)
	    	                OR
	    	                (a.access_type = 'user_type' AND a.access_value = ?)
	    	                OR
	    	                (a.access_type = 'user'      AND a.access_value = ?)
	    	            )
	    	        )
	    	        ORDER BY m.priority
	    	    """;

	    	    return jdbcTemplate.query(sql,
	    	        new Object[]{ userRole, userType, userId },
	    	        (rs, rowNum) -> DashboardObj.builder()
	    	            .dashboard_id(String.valueOf(rs.getInt("menu_id")))
	    	            .menu_id(String.valueOf(rs.getInt("menu_id")))
	    	            .menu_name(rs.getString("menu_name"))
	    	            .url(rs.getString("url"))
	    	            .level_type(rs.getString("level_type"))
	    	            .priority(rs.getString("priority"))
	    	            .status(rs.getString("status"))
	    	            .is_parent("PARENT")
	    	            .build()
	    	    );
	    	}
}

