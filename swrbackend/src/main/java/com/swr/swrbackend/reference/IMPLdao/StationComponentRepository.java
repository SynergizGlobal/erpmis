package com.swr.swrbackend.reference.IMPLdao;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.support.DataAccessUtils;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;

import com.swr.swrbackend.reference.model.StationComponent;

import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.List;

@Repository
public class StationComponentRepository {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    /**
     * RowMapper implementation for mapping ResultSet to StationComponent object
     */
    private static class StationComponentRowMapper implements RowMapper<StationComponent> {
        @Override
        public StationComponent mapRow(ResultSet rs, int rowNum) throws SQLException {
            StationComponent component = new StationComponent();
            component.setId(rs.getLong("id"));
            component.setComponentName(rs.getString("component_name"));
            return component;
        }
    }

    public Long save(StationComponent component) {
        String sql = "INSERT INTO station_components (component_name) VALUES (?)";

        KeyHolder keyHolder = new GeneratedKeyHolder();

        jdbcTemplate.update(connection -> {
            PreparedStatement ps = connection.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS);
            ps.setString(1, component.getComponentName());
            return ps;
        }, keyHolder);

        return keyHolder.getKey().longValue();
    }

    public int update(StationComponent component) {
        String sql = "UPDATE station_components SET component_name = ? WHERE id = ?";

        return jdbcTemplate.update(sql,
                component.getComponentName(),
                component.getId()
        );
    }

    public int deleteById(Long id) {
        String sql = "DELETE FROM station_components WHERE id = ?";
        return jdbcTemplate.update(sql, id);
    }

    public StationComponent findById(Long id) {
        String sql = "SELECT id, component_name FROM station_components WHERE id = ?";

        try {
            List<StationComponent> results = jdbcTemplate.query(sql, new StationComponentRowMapper(), id);
            return DataAccessUtils.singleResult(results);
        } catch (Exception e) {
            return null;
        }
    }

    public List<StationComponent> findAll() {
        String sql = "SELECT id, component_name FROM station_components ORDER BY component_name ASC";
        return jdbcTemplate.query(sql, new StationComponentRowMapper());
    }

    public boolean existsByNameExcludingId(String componentName, Long id) {
        String sql = "SELECT COUNT(*) FROM station_components WHERE LOWER(component_name) = LOWER(?) AND id != ?";
        Integer count = jdbcTemplate.queryForObject(sql, Integer.class, componentName, id);
        return count != null && count > 0;
    }

    public boolean existsByName(String componentName) {
        String sql = "SELECT COUNT(*) FROM station_components WHERE LOWER(component_name) = LOWER(?)";
        Integer count = jdbcTemplate.queryForObject(sql, Integer.class, componentName);
        return count != null && count > 0;
    }
}