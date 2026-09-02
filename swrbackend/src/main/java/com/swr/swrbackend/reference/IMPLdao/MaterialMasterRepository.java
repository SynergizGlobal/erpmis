package com.swr.swrbackend.reference.IMPLdao;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;
import com.swr.swrbackend.reference.model.MaterialDocumentItem;
import com.swr.swrbackend.reference.model.MaterialMaster;

@Repository
public class MaterialMasterRepository {

    @Autowired
    private NamedParameterJdbcTemplate jdbcTemplate;

    private static final RowMapper<MaterialDocumentItem> DOCUMENT_ROW_MAPPER = (rs, rowNum) ->
        new MaterialDocumentItem(
            rs.getLong("document_id"),
            rs.getString("document_name"),
            rs.getBoolean("mandatory"),
            rs.getBoolean("checklist")
        );

    public List<MaterialMaster> findAll() {
        String materialSql =
            "SELECT material_code, material_name, uom FROM material_master ORDER BY material_code";

        List<MaterialMaster> materials = jdbcTemplate.query(materialSql, (rs, rowNum) -> {
            MaterialMaster m = new MaterialMaster();
            m.setMaterialCode(rs.getString("material_code"));
            m.setMaterialName(rs.getString("material_name"));
            m.setUom(rs.getString("uom"));
            return m;
        });

        if (materials.isEmpty()) {
            return materials;
        }

        String documentSql =
            "SELECT md.material_code, dm.document_id, dm.document_name, md.mandatory, md.checklist " +
            "FROM material_documents md " +
            "JOIN documents_master dm ON dm.document_id = md.document_id " +
            "ORDER BY dm.document_id";

        Map<String, List<MaterialDocumentItem>> documentsByMaterial = new HashMap<>();
        jdbcTemplate.query(documentSql, rs -> {
            String code = rs.getString("material_code");
            documentsByMaterial
                .computeIfAbsent(code, k -> new ArrayList<>())
                .add(new MaterialDocumentItem(
                    rs.getLong("document_id"),
                    rs.getString("document_name"),
                    rs.getBoolean("mandatory"),
                    rs.getBoolean("checklist")
                ));
        });

        for (MaterialMaster m : materials) {
            m.setDocumentList(documentsByMaterial.getOrDefault(m.getMaterialCode(), new ArrayList<>()));
        }

        return materials;
    }

    public MaterialMaster findByCode(String materialCode) {
        String materialSql =
            "SELECT material_code, material_name, uom FROM material_master WHERE material_code = :code";
        MapSqlParameterSource params = new MapSqlParameterSource("code", materialCode);

        List<MaterialMaster> materials = jdbcTemplate.query(materialSql, params, (rs, rowNum) -> {
            MaterialMaster m = new MaterialMaster();
            m.setMaterialCode(rs.getString("material_code"));
            m.setMaterialName(rs.getString("material_name"));
            m.setUom(rs.getString("uom"));
            return m;
        });

        if (materials.isEmpty()) {
            throw new RuntimeException("Material not found with code: " + materialCode);
        }

        MaterialMaster material = materials.get(0);
        material.setDocumentList(findDocumentsForMaterial(materialCode));
        return material;
    }

    private List<MaterialDocumentItem> findDocumentsForMaterial(String materialCode) {
        String sql =
            "SELECT dm.document_id, dm.document_name, md.mandatory, md.checklist " +
            "FROM material_documents md " +
            "JOIN documents_master dm ON dm.document_id = md.document_id " +
            "WHERE md.material_code = :code ORDER BY dm.document_id";
        MapSqlParameterSource params = new MapSqlParameterSource("code", materialCode);
        return jdbcTemplate.query(sql, params, DOCUMENT_ROW_MAPPER);
    }

    public boolean existsByCode(String materialCode) {
        String sql = "SELECT COUNT(*) FROM material_master WHERE material_code = :code";
        Integer count = jdbcTemplate.queryForObject(sql, new MapSqlParameterSource("code", materialCode), Integer.class);
        return count != null && count > 0;
    }
    
    public boolean existsByName(String materialName, String excludeCode) {
        String sql;
        MapSqlParameterSource params = new MapSqlParameterSource("name", materialName.trim());

        if (excludeCode != null) {
            sql = "SELECT COUNT(*) FROM material_master " +
                  "WHERE LOWER(material_name) = LOWER(:name) AND material_code != :excludeCode";
            params.addValue("excludeCode", excludeCode);
        } else {
            sql = "SELECT COUNT(*) FROM material_master WHERE LOWER(material_name) = LOWER(:name)";
        }

        Integer count = jdbcTemplate.queryForObject(sql, params, Integer.class);
        return count != null && count > 0;
    }

    public void insertMaterial(MaterialMaster material) {
        String sql = "INSERT INTO material_master (material_code, material_name, uom) VALUES (:code, :name, :uom)";
        MapSqlParameterSource params = new MapSqlParameterSource()
                .addValue("code", material.getMaterialCode())
                .addValue("name", material.getMaterialName())
                .addValue("uom", material.getUom());
        jdbcTemplate.update(sql, params);
    }

    public void updateMaterial(MaterialMaster material) {
        String sql = "UPDATE material_master SET material_name = :name, uom = :uom WHERE material_code = :code";
        MapSqlParameterSource params = new MapSqlParameterSource()
                .addValue("name", material.getMaterialName())
                .addValue("uom", material.getUom())
                .addValue("code", material.getMaterialCode());
        int rows = jdbcTemplate.update(sql, params);
        if (rows == 0) {
            throw new RuntimeException("Material not found with code: " + material.getMaterialCode());
        }
    }

    public void replaceDocuments(String materialCode, List<MaterialDocumentItem> documents) {
        jdbcTemplate.update(
            "DELETE FROM material_documents WHERE material_code = :code",
            new MapSqlParameterSource("code", materialCode)
        );

        if (documents == null || documents.isEmpty()) {
            return;
        }

        String insertSql =
            "INSERT INTO material_documents (material_code, document_id, mandatory, checklist) " +
            "VALUES (:code, :documentId, :mandatory, :checklist)";

        List<MapSqlParameterSource> batchParams = new ArrayList<>();
        for (MaterialDocumentItem item : documents) {
            if (item.getDocumentId() == null) {
                continue;
            }
            batchParams.add(new MapSqlParameterSource()
                    .addValue("code", materialCode)
                    .addValue("documentId", item.getDocumentId())
                    .addValue("mandatory", item.isMandatory())
                    .addValue("checklist", item.isChecklist()));
        }
        if (!batchParams.isEmpty()) {
            jdbcTemplate.batchUpdate(insertSql, batchParams.toArray(new MapSqlParameterSource[0]));
        }
    }

    public boolean deleteByCode(String materialCode) {
        int rows = jdbcTemplate.update(
            "DELETE FROM material_master WHERE material_code = :code",
            new MapSqlParameterSource("code", materialCode)
        );
        return rows > 0;
    }
}