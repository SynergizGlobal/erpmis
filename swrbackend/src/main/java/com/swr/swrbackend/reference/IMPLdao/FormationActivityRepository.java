package com.swr.swrbackend.reference.IMPLdao;


import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.support.DataAccessUtils;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;

import com.swr.swrbackend.reference.model.FormationActivity;

import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.List;

@Repository
public class FormationActivityRepository {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    /**
     * RowMapper implementation for mapping ResultSet to FormationActivity object
     */
    private static class FormationActivityRowMapper implements RowMapper<FormationActivity> {
        @Override
        public FormationActivity mapRow(ResultSet rs, int rowNum) throws SQLException {
            FormationActivity activity = new FormationActivity();
            activity.setId(rs.getLong("id"));
            activity.setActivityName(rs.getString("activity_name"));
            return activity;
        }
    }

    public Long save(FormationActivity activity) {
        String sql = "INSERT INTO formation_activities (activity_name) VALUES (?)";

        KeyHolder keyHolder = new GeneratedKeyHolder();

        jdbcTemplate.update(connection -> {
            PreparedStatement ps = connection.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS);
            ps.setString(1, activity.getActivityName());
            return ps;
        }, keyHolder);

        return keyHolder.getKey().longValue();
    }

    public int update(FormationActivity activity) {
        String sql = "UPDATE formation_activities SET activity_name = ? WHERE id = ?";

        return jdbcTemplate.update(sql,
                activity.getActivityName(),
                activity.getId()
        );
    }

    public int deleteById(Long id) {
        String sql = "DELETE FROM formation_activities WHERE id = ?";
        return jdbcTemplate.update(sql, id);
    }

    public FormationActivity findById(Long id) {
        String sql = "SELECT id, activity_name FROM formation_activities WHERE id = ?";

        try {
            List<FormationActivity> results = jdbcTemplate.query(sql, new FormationActivityRowMapper(), id);
            return DataAccessUtils.singleResult(results);
        } catch (Exception e) {
            return null;
        }
    }

    public List<FormationActivity> findAll() {
        String sql = "SELECT id, activity_name FROM formation_activities ORDER BY activity_name ASC";
        return jdbcTemplate.query(sql, new FormationActivityRowMapper());
    }

    public boolean existsByNameExcludingId(String activityName, Long id) {
        String sql = "SELECT COUNT(*) FROM formation_activities WHERE LOWER(activity_name) = LOWER(?) AND id != ?";
        Integer count = jdbcTemplate.queryForObject(sql, Integer.class, activityName, id);
        return count != null && count > 0;
    }

    public boolean existsByName(String activityName) {
        String sql = "SELECT COUNT(*) FROM formation_activities WHERE LOWER(activity_name) = LOWER(?)";
        Integer count = jdbcTemplate.queryForObject(sql, Integer.class, activityName);
        return count != null && count > 0;
    }
}