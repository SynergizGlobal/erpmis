package com.swr.swrbackend.reference.Idao;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;

import com.swr.swrbackend.DTO.InspectionSubCategory;
import com.swr.swrbackend.reference.model.InspectionTestParameter;

import java.sql.PreparedStatement;
import java.sql.Statement;
import java.util.List;
import java.util.Optional;

@Repository
public class InspectionTestParameterRepository {

    private final JdbcTemplate jdbcTemplate;

    public InspectionTestParameterRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    // ─────────────────────────────────────────────
    //  Row Mapper — column names match DB exactly
    // ─────────────────────────────────────────────

    private final RowMapper<InspectionTestParameter> rowMapper = (rs, rowNum) -> {
        InspectionTestParameter tp = new InspectionTestParameter();
        tp.setInspTestParameterId(rs.getLong("insp_test_parameter_id"));
        tp.setItemIdFk(rs.getLong("item_id_fk"));
        tp.setCategoryIdFk(rs.getLong("item_category_id_fk"));
        tp.setItemSubCategoryIdFk(rs.getLong("item_sub_category_id_fk"));
        tp.setTestDescription(rs.getString("test_description"));
        tp.setAcceptanceCriteria(rs.getString("acceptance_criteria"));
        tp.setUnitOfMeasure(rs.getString("unit_of_measure"));
        tp.setFrequency(rs.getString("frequency"));
        // joined columns – present only in findAll / findById with JOIN
     // In rowMapper — add:
        try { tp.setStructureTypeFk(rs.getString("structure_type_fk")); } catch (Exception ignored) {}
        try { tp.setItemName(rs.getString("item_name")); }         catch (Exception ignored) {}
        try { tp.setCategoryName(rs.getString("Category")); }      catch (Exception ignored) {}
        try { tp.setSubCategoryName(rs.getString("Sub_category")); } catch (Exception ignored) {}
        return tp;
    };

    // ─────────────────────────────────────────────
    //  CRUD
    // ─────────────────────────────────────────────

    /** Fetch all rows with joined display names */
    public List<InspectionTestParameter> findAll() {
        String sql = """
                SELECT tp.insp_test_parameter_id,
                       tp.item_id_fk,
                       tp.item_category_id_fk,
                       tp.item_sub_category_id_fk,
                       tp.test_description,
                       tp.acceptance_criteria,
                       tp.unit_of_measure,
                       tp.frequency,
                       i.item_name,
                       i.structure_type_fk,  
                       c.Category,
                       sc.Sub_category
                FROM   Inspection_test_parameters tp
                LEFT JOIN Inspection_items        i   ON tp.item_id_fk              = i.item_id
                LEFT JOIN Inspection_category     c   ON tp.item_category_id_fk     = c.Insp_category_id
                LEFT JOIN Inspection_sub_category sc  ON tp.item_sub_category_id_fk = sc.Insp_sub_category_id
                ORDER BY tp.insp_test_parameter_id
                """;
        return jdbcTemplate.query(sql, rowMapper);
    }

    /** Fetch single row by PK */
    public Optional<InspectionTestParameter> findById(Long id) {
        String sql = """
                SELECT tp.insp_test_parameter_id,
                       tp.item_id_fk,
                       tp.item_category_id_fk,
                       tp.item_sub_category_id_fk,
                       tp.test_description,
                       tp.acceptance_criteria,
                       tp.unit_of_measure,
                       tp.frequency,
                       i.item_name,
                       i.structure_type_fk,  
                       c.Category,
                       sc.Sub_category
                FROM   Inspection_test_parameters tp
                LEFT JOIN Inspection_items        i   ON tp.item_id_fk              = i.item_id
                LEFT JOIN Inspection_category     c   ON tp.item_category_id_fk     = c.Insp_category_id
                LEFT JOIN Inspection_sub_category sc  ON tp.item_sub_category_id_fk = sc.Insp_sub_category_id
                WHERE  tp.insp_test_parameter_id = ?
                """;
        List<InspectionTestParameter> result = jdbcTemplate.query(sql, rowMapper, id);
        return result.stream().findFirst();
    }

    /** Sub-categories filtered by item + category (cascading dropdown) */
    public List<InspectionSubCategory> findSubCategoriesByItemAndCategory(Long itemId, Long categoryId) {
        String sql = """
                SELECT Insp_sub_category_id,
                       Item_id_fk,
                       Category_id_fk,
                       Sub_category
                FROM   Inspection_sub_category
                WHERE  Item_id_fk     = ?
                  AND  Category_id_fk = ?
                ORDER BY Sub_category
                """;
        return jdbcTemplate.query(sql, (rs, rn) -> {
            InspectionSubCategory sc = new InspectionSubCategory();
            sc.setInspSubCategoryId(rs.getLong("Insp_sub_category_id"));
            sc.setItemIdFk(rs.getLong("Item_id_fk"));
            sc.setCategoryIdFk(rs.getLong("Category_id_fk"));
            sc.setSubCategory(rs.getString("Sub_category"));
            return sc;
        }, itemId, categoryId);
    }

    /** INSERT – returns the IDENTITY-generated PK */
    public Long save(InspectionTestParameter tp) {
        String sql = """
                INSERT INTO Inspection_test_parameters
                    (item_id_fk, item_category_id_fk, item_sub_category_id_fk,
                     test_description, acceptance_criteria, unit_of_measure, frequency)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """;
        KeyHolder keyHolder = new GeneratedKeyHolder();
        jdbcTemplate.update(con -> {
            PreparedStatement ps = con.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS);
            ps.setLong(1, tp.getItemIdFk());
            ps.setLong(2, tp.getCategoryIdFk());
            ps.setLong(3, tp.getItemSubCategoryIdFk());
            ps.setString(4, tp.getTestDescription());
            ps.setString(5, tp.getAcceptanceCriteria());
            ps.setString(6, tp.getUnitOfMeasure());
            ps.setString(7, tp.getFrequency());
            return ps;
        }, keyHolder);
        Number key = keyHolder.getKey();
        return key != null ? key.longValue() : null;
    }

    /** UPDATE – returns rows affected */
    public int update(InspectionTestParameter tp) {
        String sql = """
                UPDATE Inspection_test_parameters
                SET    item_id_fk              = ?,
                       item_category_id_fk     = ?,
                       item_sub_category_id_fk = ?,
                       test_description        = ?,
                       acceptance_criteria     = ?,
                       unit_of_measure         = ?,
                       frequency               = ?
                WHERE  insp_test_parameter_id  = ?
                """;
        return jdbcTemplate.update(sql,
                tp.getItemIdFk(),
                tp.getCategoryIdFk(),
                tp.getItemSubCategoryIdFk(),
                tp.getTestDescription(),
                tp.getAcceptanceCriteria(),
                tp.getUnitOfMeasure(),
                tp.getFrequency(),
                tp.getInspTestParameterId());
    }

    /** DELETE by PK */
    public int deleteById(Long id) {
        return jdbcTemplate.update(
                "DELETE FROM Inspection_test_parameters WHERE insp_test_parameter_id = ?", id);
    }
}