package com.swr.swrbackend.reference.IMPLdao;


import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.support.DataAccessUtils;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;

import com.swr.swrbackend.reference.model.ElectricalBuildingType;

import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.List;

@Repository
public class ElectricalBuildingTypeRepository {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    /**
     * RowMapper implementation for mapping ResultSet to ElectricalBuildingType object
     */
    private static class ElectricalBuildingTypeRowMapper implements RowMapper<ElectricalBuildingType> {
        @Override
        public ElectricalBuildingType mapRow(ResultSet rs, int rowNum) throws SQLException {
            ElectricalBuildingType buildingType = new ElectricalBuildingType();
            buildingType.setId(rs.getLong("id"));
            buildingType.setBuildingType(rs.getString("building_type"));
            return buildingType;
        }
    }

    public Long save(ElectricalBuildingType buildingType) {
        String sql = "INSERT INTO electrical_building_type (building_type) VALUES (?)";

        KeyHolder keyHolder = new GeneratedKeyHolder();

        jdbcTemplate.update(connection -> {
            PreparedStatement ps = connection.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS);
            ps.setString(1, buildingType.getBuildingType());
            return ps;
        }, keyHolder);

        return keyHolder.getKey().longValue();
    }

    public int update(ElectricalBuildingType buildingType) {
        String sql = "UPDATE electrical_building_type SET building_type = ? WHERE id = ?";

        return jdbcTemplate.update(sql,
                buildingType.getBuildingType(),
                buildingType.getId()
        );
    }

    public int deleteById(Long id) {
        String sql = "DELETE FROM electrical_building_type WHERE id = ?";
        return jdbcTemplate.update(sql, id);
    }

    public ElectricalBuildingType findById(Long id) {
        String sql = "SELECT id, building_type FROM electrical_building_type WHERE id = ?";

        try {
            List<ElectricalBuildingType> results = jdbcTemplate.query(sql, new ElectricalBuildingTypeRowMapper(), id);
            return DataAccessUtils.singleResult(results);
        } catch (Exception e) {
            return null;
        }
    }

    public List<ElectricalBuildingType> findAll() {
        String sql = "SELECT id, building_type FROM electrical_building_type ORDER BY building_type ASC";
        return jdbcTemplate.query(sql, new ElectricalBuildingTypeRowMapper());
    }

    public boolean existsByNameExcludingId(String buildingType, Long id) {
        String sql = "SELECT COUNT(*) FROM electrical_building_type WHERE LOWER(building_type) = LOWER(?) AND id != ?";
        Integer count = jdbcTemplate.queryForObject(sql, Integer.class, buildingType, id);
        return count != null && count > 0;
    }

    public boolean existsByName(String buildingType) {
        String sql = "SELECT COUNT(*) FROM electrical_building_type WHERE LOWER(building_type) = LOWER(?)";
        Integer count = jdbcTemplate.queryForObject(sql, Integer.class, buildingType);
        return count != null && count > 0;
    }
}