package com.swr.swrbackend.reference.IMPLdao;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

import com.swr.swrbackend.reference.Idao.RfiItemRepository;
import com.swr.swrbackend.reference.model.ItemDTO;

@Repository
public class RfiItemRepositoryImpl implements RfiItemRepository {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    private final RowMapper<ItemDTO> itemRowMapper = (rs, rowNum) -> {
        ItemDTO dto = new ItemDTO();
        dto.setId(rs.getLong("id"));
        dto.setItem(rs.getString("item"));
        return dto;
    };

    @Override
    public List<ItemDTO> findAll() {
        String sql = "SELECT id, item FROM rfi_items ORDER BY item ASC";
        return jdbcTemplate.query(sql, itemRowMapper);
    }

    @Override
    public ItemDTO findById(Long id) {
        String sql = "SELECT id, item FROM rfi_items WHERE id = CAST(? AS integer)";
        try {
            return jdbcTemplate.queryForObject(sql, itemRowMapper, id);
        } catch (EmptyResultDataAccessException e) {
            return null;
        }
    }

    @Override
    public boolean existsByItem(String item, Long excludeId) {
        String sql;
        Object[] params;
        if (excludeId != null) {
            sql = "SELECT COUNT(*) FROM rfi_items WHERE UPPER(item) = UPPER(?) AND id <> CAST(? AS integer)";
            params = new Object[] { item, excludeId };
        } else {
            sql = "SELECT COUNT(*) FROM rfi_items WHERE UPPER(item) = UPPER(?)";
            params = new Object[] { item };
        }
        Integer count = jdbcTemplate.queryForObject(sql, Integer.class, params);
        return count != null && count > 0;
    }

    @Override
    public ItemDTO save(String item) {
        // Postgres-specific RETURNING clause — avoids KeyHolder.getKey(),
        // which breaks here because Postgres's JDBC driver returns every
        // column of the inserted row (id AND item) as "generated keys",
        // not just the primary key. queryForObject with RETURNING sidesteps
        // that entirely and gives us the new id directly.
        String sql = "INSERT INTO rfi_items (item) VALUES (?) RETURNING id";
        Long newId = jdbcTemplate.queryForObject(sql, Long.class, item);
        return new ItemDTO(newId, item);
    }

    @Override
    public int update(Long id, String item) {
        String sql = "UPDATE rfi_items SET item = ? WHERE id = CAST(? AS integer)";
        return jdbcTemplate.update(sql, item, id);
    }

    @Override
    public int deleteById(Long id) {
        String sql = "DELETE FROM rfi_items WHERE id = CAST(? AS integer)";
        return jdbcTemplate.update(sql, id);
    }

    @Override
    public boolean isItemInUse(Long id) {
        // Placeholder — replace `rfi_records` / `item_id` with the actual
        // table + FK column that references rfi_items in your schema.
        String sql = "SELECT COUNT(*) FROM rfi_material WHERE item_id_fk = CAST(? AS integer)";
        Integer count = jdbcTemplate.queryForObject(sql, Integer.class, id);
        return count != null && count > 0;
    }
}