package com.swr.swrbackend.reference.Idao;



import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;

import com.swr.swrbackend.DTO.InspectionCategory;
import com.swr.swrbackend.DTO.InspectionItem;
import com.swr.swrbackend.DTO.InspectionSubCategory;

import java.sql.PreparedStatement;
import java.sql.Statement;
import java.util.List;
import java.util.Optional;
 
@Repository
public class InspectionSubCategoryRepository {
 
    private final JdbcTemplate jdbcTemplate;
 
    public InspectionSubCategoryRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }
 
    // ─────────────────────────────────────────────
    //  Row Mappers
    // ─────────────────────────────────────────────
 
    private final RowMapper<InspectionSubCategory> subCategoryRowMapper = (rs, rowNum) -> {
        InspectionSubCategory sc = new InspectionSubCategory();
        sc.setInspSubCategoryId(rs.getLong("Insp_sub_category_id"));
        sc.setItemIdFk(rs.getLong("Item_id_fk"));
        sc.setCategoryIdFk(rs.getLong("Category_id_fk"));
        sc.setSubCategory(rs.getString("Sub_category"));
        // joined columns (present only in findAll/findById with JOIN)
        try { sc.setStructureTypeFk(rs.getString("structure_type_fk")); } catch (Exception ignored) {}
        try { sc.setItemName(rs.getString("item_name")); }     catch (Exception ignored) {}
        try { sc.setCategoryName(rs.getString("category")); }  catch (Exception ignored) {}
        return sc;
    };
 
    private final RowMapper<InspectionItem> itemRowMapper = (rs, rowNum) -> {
        InspectionItem item = new InspectionItem();
        item.setItemId(rs.getLong("item_id"));
        item.setStructureTypeFk(rs.getString("structure_type_fk"));
        item.setItemCode(rs.getString("item_code"));
        item.setItemName(rs.getString("item_name"));
        return item;
    };
 
    private final RowMapper<InspectionCategory> categoryRowMapper = (rs, rowNum) -> {
        InspectionCategory cat = new InspectionCategory();
        cat.setInspCategoryId(rs.getLong("Insp_category_id"));
        cat.setCategory(rs.getString("Category"));
        return cat;
    };
 
    // ─────────────────────────────────────────────
    //  Sub-Category CRUD
    // ─────────────────────────────────────────────
 
    /** Fetch all sub-categories with item name and category name via JOIN */
    public List<InspectionSubCategory> findAll() {
        String sql = """
                SELECT sc.Insp_sub_category_id,
                       sc.Item_id_fk,
                       sc.Category_id_fk,
                       sc.Sub_category,
                       i.item_name,
                       i.structure_type_fk,
                       c.Category
                FROM   Inspection_sub_category sc
                LEFT JOIN Inspection_items     i  ON sc.Item_id_fk    = i.item_id
                LEFT JOIN Inspection_category  c  ON sc.Category_id_fk = c.Insp_category_id
                ORDER BY sc.Insp_sub_category_id
                """;
        return jdbcTemplate.query(sql, subCategoryRowMapper);
    }
 
    /** Fetch single sub-category by PK */
    public Optional<InspectionSubCategory> findById(Long id) {
        String sql = """
                SELECT sc.Insp_sub_category_id,
                       sc.Item_id_fk,
                       sc.Category_id_fk,
                       sc.Sub_category,
                       i.item_name,
                       i.structure_type_fk,
                       c.Category
                FROM   Inspection_sub_category sc
                LEFT JOIN Inspection_items     i  ON sc.Item_id_fk    = i.item_id
                LEFT JOIN Inspection_category  c  ON sc.Category_id_fk = c.Insp_category_id
                WHERE  sc.Insp_sub_category_id = ?
                """;
        List<InspectionSubCategory> result = jdbcTemplate.query(sql, subCategoryRowMapper, id);
        return result.stream().findFirst();
    }
 
    /** Insert a new sub-category; returns the generated PK */
    public Long save(InspectionSubCategory sc) {
        String sql = """
                INSERT INTO Inspection_sub_category (Item_id_fk, Category_id_fk, Sub_category)
                VALUES (?, ?, ?)
                """;
        KeyHolder keyHolder = new GeneratedKeyHolder();
        jdbcTemplate.update(con -> {
            PreparedStatement ps = con.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS);
            ps.setLong(1, sc.getItemIdFk());
            ps.setLong(2, sc.getCategoryIdFk());
            ps.setString(3, sc.getSubCategory());
            return ps;
        }, keyHolder);
 
        Number key = keyHolder.getKey();
        return key != null ? key.longValue() : null;
    }
 
    /** Update an existing sub-category */
    public int update(InspectionSubCategory sc) {
        String sql = """
                UPDATE Inspection_sub_category
                SET    Item_id_fk    = ?,
                       Category_id_fk = ?,
                       Sub_category   = ?
                WHERE  Insp_sub_category_id = ?
                """;
        return jdbcTemplate.update(sql,
                sc.getItemIdFk(),
                sc.getCategoryIdFk(),
                sc.getSubCategory(),
                sc.getInspSubCategoryId());
    }
 
    /** Delete by PK */
    public int deleteById(Long id) {
        return jdbcTemplate.update(
                "DELETE FROM Inspection_sub_category WHERE Insp_sub_category_id = ?", id);
    }
 
 
    public List<InspectionItem> findItemsByStructureType(String structureTypeFk) {
        String sql = "SELECT item_id, structure_type_fk, item_code, item_name " +
                     "FROM Inspection_items " +
                     "WHERE structure_type_fk = ? " +
                     "ORDER BY item_name";
        return jdbcTemplate.query(sql, itemRowMapper, structureTypeFk);
    }
 
    public List<InspectionCategory> findAllCategories() {
        return jdbcTemplate.query(
                "SELECT Insp_category_id, Category FROM Inspection_category ORDER BY Category",
                categoryRowMapper);
    }

	
}