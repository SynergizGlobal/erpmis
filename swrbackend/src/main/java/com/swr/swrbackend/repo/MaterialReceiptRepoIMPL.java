package com.swr.swrbackend.repo;


import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.BeanPropertyRowMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import org.springframework.util.StringUtils;
import com.swr.swrbackend.DTO.MaterialDocumentDTO;
import com.swr.swrbackend.DTO.MaterialDropdownDTO;
import com.swr.swrbackend.DTO.ProjectDropdownDTO;
import com.swr.swrbackend.DTO.QualityInspectionRequestDTO;
import com.swr.swrbackend.DTO.ReferenceItem;
import com.swr.swrbackend.DTO.SectionDropdownDTO;
import com.swr.swrbackend.common.CommonConstants;
import com.swr.swrbackend.dms.dto.ContractDTO;


@Repository
public class MaterialReceiptRepoIMPL implements IMaterialReceiptRepo {
	
	
	@Autowired
	private JdbcTemplate jdbcTemplate;

	@Override
	public List<ProjectDropdownDTO> getProjectsListForQualityInspection(QualityInspectionRequestDTO requestDTO) throws Exception{

		        try {
		         
		        	
		            StringBuilder qry = new StringBuilder(
		                "SELECT DISTINCT " +
		                "    p.project_id  AS projectIdFk, " +
		                "    p.project_name AS projectName " +
		                "FROM contract c " +
		                "LEFT JOIN project p ON c.project_id_fk = p.project_id " 
		            +   "WHERE c.contract_status_fk IN ('In Progress', 'Not Awarded') "
		            );
		 
		            List<Object> params = new ArrayList<>();
		 
		            // ── Role check ────────────────────────────────────────────────────
		            boolean isAdminOrManagement =
		                    CommonConstants.USER_TYPE_MANAGEMENT.equals(requestDTO.getUserType())
		                    || CommonConstants.ROLE_CODE_IT_ADMIN.equals(requestDTO.getUserRoleCode());
		 
		            System.out.println("isAdmin or ma"+ isAdminOrManagement);
		           
		            if (!isAdminOrManagement) {
		                qry.append(
		                    "AND ( " +
		                    "    c.hod_user_id_fk = ? " +
		                    "    OR c.dy_hod_user_id_fk = ? " +
		                    "    OR c.contract_id IN ( " +
		                    "        SELECT contract_id_fk " +
		                    "        FROM contract_executive " +
		                    "        WHERE executive_user_id_fk = ? " +
		                    "    ) " +
		                    "    OR c.contract_id IN ( " +
		                    "        SELECT contract_id_fk " +
		                    "        FROM structure_contract_responsible_people " +
		                    "        WHERE responsible_people_id_fk = ? " +
		                    "    ) " +
		                    ") "
		                );
		                // Same user_id for all 4 role checks
		                params.add(requestDTO.getUserId()); // HOD
		                params.add(requestDTO.getUserId()); // Dy. HOD
		                params.add(requestDTO.getUserId()); // Contract Executive
		                params.add(requestDTO.getUserId()); // Responsible Person
		            }
		            // IT Admin / Management → no extra filter, sees all projects
		 
		            qry.append("ORDER BY p.project_name ASC");
		 
		
		 
		            return jdbcTemplate.query(
		                    qry.toString(),
		                    params.toArray(),
		                    new BeanPropertyRowMapper<>(ProjectDropdownDTO.class)
		            );
		 
		        } catch (Exception e) {
		    
		            throw new Exception("Failed to fetch projects for quality inspection", e);
		        }
		    }



		   @Override
		    public List<SectionDropdownDTO> getSections(String projectId) throws Exception {
		        try {
		            String qry;
		            Object[] params;
		 
		            if (StringUtils.hasText(projectId)) {
		                // ── Project selected → get its linked section only ────────────
		                qry =
		                    "SELECT s.id  AS section_id,  s.section AS section_name\r\n"
		                    + "from block_section s \r\n"
		                    + "left join project p on s.project_id_fk = p.project_id\r\n"
		                    + "where s.project_id_fk = ? and s.section is not null";
		                params = new Object[]{projectId};
		 
		            } else {
		                // ── No project → return all sections ─────────────────────────
		                qry =
		                    "SELECT id as section_id, section AS section_name " +
		                    "FROM block_section where section is not null " +
		                    "ORDER BY section ASC";
		                params = new Object[]{};
		            }
		 
		            return jdbcTemplate.query(
		                    qry,
		                    params,
		                    new BeanPropertyRowMapper<>(SectionDropdownDTO.class)
		            );
		 
		        } catch (Exception e) {
		          
		            throw new Exception("Failed to fetch sections", e);
		        }
		    }


		   @Override
		   public List<ContractDTO> getContractsListForQualityInspection(QualityInspectionRequestDTO requestDTO)
				throws Exception {
			   try {
				   
		            // ── Base query (same for all roles) ──────────────────────────────
		            StringBuilder qry = new StringBuilder(
		                "SELECT DISTINCT " +
		                "    c.contract_id   AS id, " +
		                "    c.contract_short_name AS name " +
		                "FROM contract c " 
		               + "WHERE c.contract_status_fk IN ('In Progress', 'Not Started', 'Not Awarded') "
		            );
		 
		            List<Object> params = new ArrayList<>();
		 
		            // ── Role check ────────────────────────────────────────────────────
		            boolean isAdminOrManagement =
		                    CommonConstants.USER_TYPE_MANAGEMENT.equals(requestDTO.getUserType())
		                    || CommonConstants.ROLE_CODE_IT_ADMIN.equals(requestDTO.getUserRoleCode());
		 
		            // ── Project filter (optional — works for all roles) ───────────────
		            if (StringUtils.hasText(requestDTO.getProjectIdFk())) {
		                qry.append("AND c.project_id_fk = ? ");
		                params.add(requestDTO.getProjectIdFk());
		            }
		 
		            // ── Normal user → restrict to their assigned contracts ────────────
		            if (!isAdminOrManagement) {
		                qry.append(
		                    "AND ( " +
		                    "    c.hod_user_id_fk = ? " +
		                    "    OR c.dy_hod_user_id_fk = ? " +
		                    "    OR c.contract_id IN ( " +
		                    "        SELECT contract_id_fk " +
		                    "        FROM contract_executive " +
		                    "        WHERE executive_user_id_fk = ? " +
		                    "    ) " +
		                    "    OR c.contract_id IN ( " +
		                    "        SELECT contract_id_fk " +
		                    "        FROM structure_contract_responsible_people " +
		                    "        WHERE responsible_people_id_fk = ? " +
		                    "    ) " +
		                    ") "
		                );
		                params.add(requestDTO.getUserId()); // HOD
		                params.add(requestDTO.getUserId()); // Dy. HOD
		                params.add(requestDTO.getUserId()); // Contract Executive
		                params.add(requestDTO.getUserId()); // Responsible Person
		            }
		            // IT Admin / Management → no user filter, sees all contracts
		 
		            qry.append("ORDER BY c.contract_short_name ASC");
		 
		            return jdbcTemplate.query(
		                    qry.toString(),
		                    params.toArray(),
		                    new BeanPropertyRowMapper<>(ContractDTO.class)
		            );
		 
		        } catch (Exception e) {
		     
		            throw new Exception("Failed to fetch contracts for quality inspection", e);
		        }
		    }

		   @Override
		    public List<MaterialDropdownDTO> getMaterialsList() {
		        String sql = "SELECT material_code, material_name FROM material_master ORDER BY material_name";

		        return jdbcTemplate.query(sql, (rs, rowNum) ->
		            new MaterialDropdownDTO(
		                rs.getString("material_code"),
		                rs.getString("material_name")
		            )
		        );
		    }
		   
		   @Override
		    public List<MaterialDocumentDTO> getDocumentsByMaterialNames(List<String> materialNames) {
		        try {
		            if (materialNames == null || materialNames.isEmpty()) {
		                return new ArrayList<>();
		            }

		            // Build "?, ?, ?" — one placeholder per material name
		            String placeholders = materialNames.stream()
		                    .map(name -> "?")
		                    .collect(Collectors.joining(", "));

		            String qry =
		                "SELECT mm.material_name AS materialName, " +
		                "       dm.document_id AS documentId, " +
		                "       dm.document_name AS documentName, " +
		                "       md.mandatory AS mandatory, " +
		                "       md.checklist AS checklist " +
		                "FROM material_documents md " +
		                "JOIN documents_master dm ON dm.document_id = md.document_id " +
		                "JOIN material_master mm ON mm.material_code = md.material_code " +
		                "WHERE LOWER(mm.material_name) IN (" + placeholders + ") " +
		                "ORDER BY mm.material_name, dm.document_id";

		            // Lowercase each param to match the LOWER() comparison
		            Object[] params = materialNames.stream()
		                    .map(name -> name.trim().toLowerCase())
		                    .toArray();

		            return jdbcTemplate.query(
		                    qry,
		                    params,
		                    new BeanPropertyRowMapper<>(MaterialDocumentDTO.class)
		            );

		        } catch (Exception e) {
		            throw new RuntimeException("Failed to fetch documents for the selected materials", e);
		        }
		    }
		   @Override
		   public List<ReferenceItem> findAllMaterials() {
		        String sql = "SELECT material_code, material_name FROM material_master ORDER BY material_name";
		        return jdbcTemplate.query(sql, (rs, rowNum) ->
		            new ReferenceItem(rs.getString("material_code"), rs.getString("material_name"))
		        );
		    }
		   @Override
		   public List<ReferenceItem> findAllUoms() {
		        String sql = "SELECT unit FROM unit ORDER BY unit";
		        return jdbcTemplate.query(sql, (rs, rowNum) ->
		            new ReferenceItem(rs.getString("unit"), rs.getString("unit"))
		        );
		    }
}
