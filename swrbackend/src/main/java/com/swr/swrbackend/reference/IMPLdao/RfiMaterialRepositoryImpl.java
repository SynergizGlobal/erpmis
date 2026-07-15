package com.swr.swrbackend.reference.IMPLdao;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

import com.swr.swrbackend.reference.Idao.RfiMaterialRepository;
import com.swr.swrbackend.reference.model.ItemDTO;
import com.swr.swrbackend.reference.model.MaterialGroupDTO;

@Repository
public class RfiMaterialRepositoryImpl implements RfiMaterialRepository {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    private final RowMapper<ItemDTO> itemRowMapper = (rs, rowNum) -> {
        ItemDTO dto = new ItemDTO();
        dto.setId(rs.getLong("id"));
        dto.setItem(rs.getString("item"));
        return dto;
    };

    private final RowMapper<MaterialGroupDTO> groupRowMapper = (rs, rowNum) -> {
        MaterialGroupDTO dto = new MaterialGroupDTO();
        dto.setItemIdFk(rs.getLong("item_id_fk"));
        dto.setItem(rs.getString("item"));
        dto.setMaterial(rs.getString("material"));
        return dto;
    };

    @Override
    public List<ItemDTO> findAllItems() {
        String sql = "SELECT id, item FROM rfi_items ORDER BY item ASC";
        return jdbcTemplate.query(sql, itemRowMapper);
    }

    @Override
    public List<MaterialGroupDTO> findGroupedByItem() {
        // STRING_AGG is the Postgres equivalent of MySQL's GROUP_CONCAT
        String sql =
                "SELECT i.id AS item_id_fk, i.item AS item, " +
                "STRING_AGG(m.material, ',' ORDER BY m.material) AS material " +
                "FROM rfi_items i " +
                "JOIN rfi_material m ON m.item_id_fk = i.id " +
                "GROUP BY i.id, i.item " +
                "ORDER BY i.item ASC";
        return jdbcTemplate.query(sql, groupRowMapper);
    }

    @Override
    public void addMaterials(Long itemIdFk, List<String> materials) {
        String sql =
                "INSERT INTO rfi_material (item_id_fk, material) VALUES (CAST(? AS integer), ?) " +
                "ON CONFLICT (item_id_fk, material) DO NOTHING";
        for (String material : materials) {
            jdbcTemplate.update(sql, itemIdFk, material);
        }
    }

    @Override
    public void replaceMaterials(Long oldItemIdFk, Long newItemIdFk, List<String> materials) {
        deleteByItem(oldItemIdFk);
        addMaterials(newItemIdFk, materials);
    }

    @Override
    public int deleteByItem(Long itemIdFk) {
        String sql = "DELETE FROM rfi_material WHERE item_id_fk = CAST(? AS integer)";
        return jdbcTemplate.update(sql, itemIdFk);
    }

    @Override
    public boolean itemExists(Long itemIdFk) {
        String sql = "SELECT COUNT(*) FROM rfi_items WHERE id = CAST(? AS integer)";
        Integer count = jdbcTemplate.queryForObject(sql, Integer.class, itemIdFk);
        return count != null && count > 0;
    }
}
