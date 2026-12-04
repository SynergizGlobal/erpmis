package com.er.erbackend.repo;

import java.math.BigDecimal;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

import com.er.erbackend.DTO.Dashboard;
import com.er.erbackend.DTO.DashboardMenuDTO;
import com.er.erbackend.DTO.DashboardSubMenuDTO;
import com.er.erbackend.DTO.Project;
import com.er.erbackend.entity.User;

@Repository
public class DashboardRepository implements IDashboardRepository {

	@Autowired
	private JdbcTemplate jdbcTemplate;

	@Override
	public List<Dashboard> getDashboardsList(String dashboardType, User user) {
		String sql = """
				SELECT DISTINCT
				    tum.dashboard_id,
				    tum.dashboard_name,
				    dashboard_url,
				    tum.priority,
				    icon_path,
				    mobile_view
				FROM dashboard tum
				LEFT JOIN user_module m ON tum.module_name_fk = m.module_fk
				WHERE m.executive_id_fk = ?
				  AND m.soft_delete_status = ?
				  AND parent_dashboard_id_sr_fk = tum.dashboard_id
				  AND tum.soft_delete_status_fk = ?
				  AND dashboard_type_fk = ?
				  AND (
				      (SELECT COUNT(*)
				       FROM dashboard_access
				       WHERE dashboard_id_fk = tum.dashboard_id
				         AND (access_value = ? OR access_value = ? OR access_value = ?)
				      ) > 0
				      OR dashboard_url IS NULL
				      OR dashboard_url = ''
				  )
				ORDER BY priority
				""";
		return jdbcTemplate.query(sql,
				new Object[] { user.getUserId(), "Active", "Active", dashboardType, user.getUserTypeFk(), user.getUserRoleNameFk(), user.getUserId() },
				new RowMapper<Dashboard>() {
					@Override
					public Dashboard mapRow(ResultSet resultSet, int rowNum) throws SQLException {
						Dashboard dashboard = new Dashboard();
						dashboard.setTableauDashboardId(resultSet.getString("dashboard_id"));
						dashboard.setTableauDashboardName(resultSet.getString("dashboard_name"));
						//dashboard.setWork_id_fk(resultSet.getString("work_id_fk"));
						dashboard.setTableauUrl(resultSet.getString("dashboard_url"));
						dashboard.setPriority(resultSet.getString("priority"));
						dashboard.setImagePath(resultSet.getString("icon_path"));
						List<Dashboard> tableauSubList = getTableauSubList(dashboard.getTableauDashboardId(), user);
						if (!tableauSubList.isEmpty() && tableauSubList.size() > 0) {
							dashboard.setTableauSubList(tableauSubList);
						}

						return dashboard;
					}
				});
	}

	private List<Dashboard> getTableauSubList(String parentId, User user) {
		String sql = """
				SELECT DISTINCT
				    tum.dashboard_id,
				    tum.dashboard_name,
				    tum.dashboard_url,
				    tum.priority,
				    icon_path,
				    mobile_view
				FROM dashboard tum
				WHERE parent_dashboard_id_sr_fk <> tum.dashboard_id
				  AND parent_dashboard_id_sr_fk = ?
				  AND tum.soft_delete_status_fk = ?
				  AND (
				      (SELECT COUNT(*)
				       FROM dashboard_access
				       WHERE dashboard_id_fk = tum.dashboard_id
				         AND (access_value = ? OR access_value = ? OR access_value = ?)
				      ) > 0
				      OR dashboard_url IS NULL
				      OR dashboard_url = ''
				  )
				ORDER BY priority
				""";
		return jdbcTemplate.query(sql, new Object[] { parentId, "Active", user.getUserTypeFk(), user.getUserRoleNameFk(), user.getUserId() },
				new RowMapper<Dashboard>() {
					@Override
					public Dashboard mapRow(ResultSet resultSet, int rowNum) throws SQLException {
						Dashboard dashboard = new Dashboard();
						dashboard.setTableauDashboardId(resultSet.getString("dashboard_id"));
						dashboard.setTableauDashboardName(resultSet.getString("dashboard_name"));
						//dashboard.setWork_id_fk(resultSet.getString("work_id_fk"));
						dashboard.setTableauUrl(resultSet.getString("dashboard_url"));
						dashboard.setPriority(resultSet.getString("priority"));
						dashboard.setImagePath(resultSet.getString("icon_path"));
						List<Dashboard> tableauSubList = getTableauSubListLevel2(dashboard.getTableauDashboardId(), user);
						if (!tableauSubList.isEmpty() && tableauSubList.size() > 0) {
							dashboard.setTableauSubList(tableauSubList);
						}

						return dashboard;
					}
				});
	}

	private List<Dashboard> getTableauSubListLevel2(String parentId, User user) {
		String sql =  """
			    SELECT DISTINCT 
		        tum.dashboard_id,
		        tum.dashboard_name,
		        tum.priority,
		        icon_path
		    FROM dashboard tum
		    WHERE parent_dashboard_id_sr_fk <> tum.dashboard_id
		      AND parent_dashboard_id_sr_fk = ?
		      AND tum.soft_delete_status_fk = ?
		      AND (
		          SELECT COUNT(*) 
		          FROM dashboard_access 
		          WHERE dashboard_id_fk = tum.dashboard_id 
		            AND (access_value = ? OR access_value = ? OR access_value = ?)
		      ) > 0
		    ORDER BY priority
		    """;
		return jdbcTemplate.query(sql, new Object[] { parentId, "Active", user.getUserId(), user.getUserRoleNameFk(), user.getUserTypeFk() },
				new RowMapper<Dashboard>() {
					@Override
					public Dashboard mapRow(ResultSet resultSet, int rowNum) throws SQLException {
						Dashboard dashboard = new Dashboard();
						dashboard.setTableauDashboardId(resultSet.getString("dashboard_id"));
						dashboard.setTableauDashboardName(resultSet.getString("dashboard_name"));
						//dashboard.setWork_id_fk(resultSet.getString("work_id_fk"));
						dashboard.setTableauUrl(resultSet.getString("dashboard_url"));
						dashboard.setPriority(resultSet.getString("priority"));
						dashboard.setImagePath(resultSet.getString("icon_path"));

						return dashboard;
					}
				});
	}
	
	public List<DashboardMenuDTO> getActiveMenuItems() {

	    String mainMenuSql = """
	        SELECT menu_id,
	               menu_name,
	               url,
	               has_sub_menu
	        FROM dashboard_menu
	        WHERE status = TRUE
	          AND level_type = 'project'
	        ORDER BY priority
	        """;

	    List<DashboardMenuDTO> menuList = jdbcTemplate.query(mainMenuSql, (rs, rowNum) -> {
	        DashboardMenuDTO menu = new DashboardMenuDTO();
	        menu.setMenuId(rs.getInt("menu_id"));
	        menu.setMenuName(rs.getString("menu_name"));
	        menu.setUrl(rs.getString("url"));
	        menu.setHasSubMenu(rs.getBoolean("has_sub_menu"));
	        return menu;
	    });

	    String subMenuSql = """
	        SELECT sub_menu_id,
	               menu_id AS menu_id_fk,
	               sub_menu_name,
	               url
	        FROM dashboard_sub_menu
	        WHERE status = TRUE
	          AND level_type = 'project'
	          AND menu_id = ?
	        ORDER BY priority
	        """;

	    for (DashboardMenuDTO menu : menuList) {
	        List<DashboardSubMenuDTO> subMenuList = jdbcTemplate.query(
	            subMenuSql,
	            new Object[]{menu.getMenuId()},
	            (rs, rowNum) -> {
	                DashboardSubMenuDTO sub = new DashboardSubMenuDTO();
	                sub.setSubMenuId(rs.getInt("sub_menu_id"));
	                sub.setSubMenuName(rs.getString("sub_menu_name"));
	                sub.setUrl(rs.getString("url"));
	                return sub;
	            });

	        menu.setSubMenus(subMenuList);
	    }

	    return menuList;
	}
	public List<DashboardMenuDTO> getDashboardLink(String levelType, String menuName) {

	    StringBuilder sql = new StringBuilder();

	    sql.append("""
	        SELECT url
	        FROM (
	            SELECT
	                dm.url,
	                dm.level_type,
	                dm.menu_name
	            FROM dashboard_menu dm
	            WHERE dm.active = TRUE
	              AND dm.status = TRUE

	            UNION ALL

	            SELECT
	                dsm.url,
	                dm.level_type,
	                dsm.sub_menu_name AS menu_name
	            FROM dashboard_sub_menu dsm
	            INNER JOIN dashboard_menu dm
	                ON dm.menu_id = dsm.menu_id
	            WHERE dsm.active = TRUE
	              AND dsm.status = TRUE
	        ) combined
	        WHERE 1 = 1
	        """);

	    List<Object> params = new ArrayList<>();

	    if (levelType != null && !levelType.trim().isEmpty()) {
	        sql.append(" AND level_type = ? ");
	        params.add(levelType);
	    }

	    if (menuName != null && !menuName.trim().isEmpty()) {
	        sql.append(" AND menu_name = ? ");
	        params.add(menuName);
	    }

	    return jdbcTemplate.query(
	        sql.toString(),
	        params.toArray(),
	        (rs, rowNum) -> {
	            DashboardMenuDTO dto = new DashboardMenuDTO();
	            dto.setUrl(rs.getString("url"));
	            return dto;
	        });
	}
	@Override
	public List<Project> getDailyProgressReport(String fromDate, String toDate, String projectId) {
	    String sql =
	        "SELECT * FROM dbo.fn_daily_progress_report(?, CAST(? AS date), CAST(? AS date)) " +
	        "ORDER BY " +
	        "  CASE " +
	        "    WHEN activity_display ILIKE '%earthwork%' THEN 1 " +
	        "    WHEN activity_display ILIKE '%blanket%'   THEN 2 " +
	        "    WHEN structure_type ILIKE '%bridge%' " +
	        "      OR structure_type IN ('ROB', 'RUB')    THEN 3 " +
	        "    ELSE 4 " +
	        "  END, " +
	        "  activity_display, " +         
	        "  section_chainage DESC, " +    
	        "  structure";

	    return jdbcTemplate.query(sql, (rs, rowNum) -> {
	        BigDecimal actualTillDate = rs.getBigDecimal("actual_till_date");
	        BigDecimal actualForDay   = rs.getBigDecimal("actual_for_day");

	        return Project.builder()
	            .section(rs.getString("section"))
	            .structure_type(rs.getString("activity_display"))
	            .structure(rs.getString("structure"))
	            .unit(rs.getString("unit"))
	            .scope(rs.getString("scope"))
	            .planned_till_date(rs.getBigDecimal("planned_till_date"))
	            .actual_till_date(actualTillDate)
	            .asking_rate_per_day(rs.getBigDecimal("asking_rate_per_day"))
	            .actual_for_day(actualForDay)
	            .cumulative_actual(actualTillDate)
	            .mp_deployment(rs.getString("mp_deployment"))
	            .manpower_deployment(rs.getString("manpower_deployment"))
	            .tdc(rs.getObject("tdc", LocalDate.class))
	            .build();
	    }, projectId, fromDate, toDate);
	}

}
