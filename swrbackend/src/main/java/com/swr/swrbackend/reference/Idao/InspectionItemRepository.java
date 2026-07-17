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

import com.swr.swrbackend.DTO.InspectionItem;

@Repository
public class InspectionItemRepository {

	    @Autowired
	    private JdbcTemplate jdbcTemplate;
	 
	    private static class InspectionItemRowMapper implements RowMapper<InspectionItem> {
	        @Override
	        public InspectionItem mapRow(ResultSet rs, int rowNum) throws SQLException {
	            InspectionItem item = new InspectionItem();
	            item.setItemId(rs.getLong("item_id"));
	            item.setStructureTypeFk(rs.getString("structure_type_fk"));
	            item.setItemCode(rs.getString("item_code"));
	            item.setItemName(rs.getString("item_name"));
	            return item;
	        }
	    }
	    
	    public Long save(InspectionItem item) {

	        String sql = "INSERT INTO inspection_items " +
	                     "(structure_type_fk, item_code, item_name) " +
	                     "VALUES (?, ?, ?)";

	        KeyHolder keyHolder = new GeneratedKeyHolder();

	        jdbcTemplate.update(connection -> {

	            PreparedStatement ps =
	                    connection.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS);

	            ps.setString(1, item.getStructureTypeFk());
	            ps.setString(2, item.getItemCode());
	            ps.setString(3, item.getItemName());

	            return ps;

	        }, keyHolder);

	        Number id = (Number) keyHolder.getKeys().get("item_id");
	        return id.longValue();	  
	        }
	    
	    
	    public int update(InspectionItem item) {
	        String sql = "UPDATE inspection_items SET structure_type_fk = ?, item_code = ?, item_name = ? WHERE item_id = ?";
	        
	        return jdbcTemplate.update(sql,
	                item.getStructureTypeFk(),
	                item.getItemCode(),
	                item.getItemName(),
	                item.getItemId()
	        );
	    }
	    
	    public int deleteById(Long itemId) {
	        String sql = "DELETE FROM inspection_items WHERE item_id = ?";
	        return jdbcTemplate.update(sql, itemId);
	    }
	 
	    
	    public InspectionItem findById(Long itemId) {
	        String sql = "SELECT item_id, structure_type_fk, item_code, item_name FROM inspection_items WHERE item_id = ?";
	        
	        try {
	            return jdbcTemplate.queryForObject(sql, new Object[]{itemId}, new InspectionItemRowMapper());
	        } catch (Exception e) {
	            return null;
	        }
	    }
	    
	    public List<InspectionItem> findAll() {
	        String sql = "SELECT item_id, structure_type_fk, item_code, item_name FROM inspection_items ORDER BY item_id DESC";
	        return jdbcTemplate.query(sql, new InspectionItemRowMapper());
	    }
	    
	    public boolean existsByItemCode(String itemCode) {
	        String sql = "SELECT COUNT(*) FROM inspection_items WHERE item_code = ?";
	        Integer count = jdbcTemplate.queryForObject(sql, new Object[]{itemCode}, Integer.class);
	        return count != null && count > 0;
	    }
	    
	    public boolean existsByItemCodeExcludingId(String itemCode, Long itemId) {
	        String sql = "SELECT COUNT(*) FROM inspection_items WHERE item_code = ? AND item_id != ?";
	        Integer count = jdbcTemplate.queryForObject(sql, new Object[]{itemCode, itemId}, Integer.class);
	        return count != null && count > 0;
	    }


		public List<InspectionItem> getAllStructureTypeFk() {
		    String sql = "SELECT DISTINCT structure_type_fk FROM inspection_items ORDER BY structure_type_fk";
		    return jdbcTemplate.query(sql, (rs, rowNum) -> {
		        InspectionItem item = new InspectionItem();
		        item.setStructureTypeFk(rs.getString("structure_type_fk"));
		        return item;
		    });
		}
		

}
