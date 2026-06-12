package com.swr.swrbackend.reference.Idao;

import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;

import com.swr.swrbackend.DTO.InspectionCategory;

@Repository
public class InspectionCategoryRepository {
	
	
	
	     @Autowired
	    private JdbcTemplate jdbcTemplate;
	 
	    /**
	     * RowMapper implementation for mapping ResultSet to InspectionCategory object
	     */
	    private static class InspectionCategoryRowMapper implements RowMapper<InspectionCategory> {
	        @Override
	        public InspectionCategory mapRow(ResultSet rs, int rowNum) throws SQLException {
	            InspectionCategory category = new InspectionCategory();
	            category.setInspCategoryId(rs.getLong("insp_category_id"));
	            category.setCategory(rs.getString("category"));
	            return category;
	        }
	    }
	    
	    
	    public Long save(InspectionCategory category) {
	        String sql = "INSERT INTO inspection_category (category) VALUES (?)";
	        
	        KeyHolder keyHolder = new GeneratedKeyHolder();
	        
	        jdbcTemplate.update(connection -> {
	            PreparedStatement ps = connection.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS);
	            ps.setString(1, category.getCategory());
	            return ps;
	        }, keyHolder);
	        
	        return keyHolder.getKey().longValue();
	    }
	    
	    public int update(InspectionCategory category) {
	        String sql = "UPDATE inspection_category SET category = ? WHERE insp_category_id = ?";
	        
	        return jdbcTemplate.update(sql,
	                category.getCategory(),
	                category.getInspCategoryId()
	        );
	    }
	    
	    public int deleteById(Long inspCategoryId) {
	        String sql = "DELETE FROM inspection_category WHERE insp_category_id = ?";
	        return jdbcTemplate.update(sql, inspCategoryId);
	    }
	 
	    
	    public InspectionCategory findById(Long inspCategoryId) {
	        String sql = "SELECT insp_category_id, category FROM inspection_category WHERE insp_category_id = ?";
	        
	        try {
	            return jdbcTemplate.queryForObject(sql, new Object[]{inspCategoryId}, new InspectionCategoryRowMapper());
	        } catch (Exception e) {
	            return null;
	        }
	    }
	    
	    public List<InspectionCategory> findAll() {
	        String sql = "SELECT insp_category_id, category FROM inspection_category ORDER BY insp_category_id DESC";
	        return jdbcTemplate.query(sql, new InspectionCategoryRowMapper());
	    }
	 
	    public boolean existsByCategoryExcludingId(String category, Long inspCategoryId) {
	        String sql = "SELECT COUNT(*) FROM inspection_category WHERE category = ? AND insp_category_id != ?";
	        Integer count = jdbcTemplate.queryForObject(sql, new Object[]{category, inspCategoryId}, Integer.class);
	        return count != null && count > 0;
	    }
	    
	    public boolean existsByCategory(String category) {
	        String sql = "SELECT COUNT(*) FROM inspection_category WHERE category = ?";
	        Integer count = jdbcTemplate.queryForObject(sql, new Object[]{category}, Integer.class);
	        return count != null && count > 0;
	    }
	 
	 
}
