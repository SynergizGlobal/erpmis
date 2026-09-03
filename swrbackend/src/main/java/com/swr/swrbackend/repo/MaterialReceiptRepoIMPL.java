package com.swr.swrbackend.repo;


import java.io.IOException;
import java.math.BigDecimal;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.sql.Timestamp;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataAccessException;
import org.springframework.jdbc.core.BeanPropertyRowMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import com.swr.swrbackend.DTO.MaterialDocumentDTO;
import com.swr.swrbackend.DTO.MaterialDropdownDTO;
import com.swr.swrbackend.DTO.MaterialReceipt;
import com.swr.swrbackend.DTO.MaterialReceiptDto;
import com.swr.swrbackend.DTO.ProjectDropdownDTO;
import com.swr.swrbackend.DTO.QualityInspectionRequestDTO;
import com.swr.swrbackend.DTO.ReceiptDocumentDto;
import com.swr.swrbackend.DTO.ReceiptItemDto;
import com.swr.swrbackend.DTO.ReferenceItem;
import com.swr.swrbackend.DTO.SectionDropdownDTO;
import com.swr.swrbackend.common.CommonConstants;
import com.swr.swrbackend.dms.dto.ContractDTO;

import jakarta.transaction.Transactional;
import jakarta.xml.bind.ValidationException;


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



		   @Transactional
		   public String save(MaterialReceiptDto dto, String userId, String userName, String userRoleCode, boolean isResubmission) throws DataAccessException, ValidationException {
		       boolean isNew = (dto.getReceiptId() == null);
		       String receiptId = isNew ? generateReceiptId(dto) : dto.getReceiptId();
		       boolean isSubmit = "SUBMITTED".equals(dto.getStatus());

		       if (isNew) {
		    	   jdbcTemplate.update("""
		    			    INSERT INTO material_receipt
		    			    (receipt_id, project_id, section_id, contract_id, source_supplier,
		    			     batch_lot_no, invoice_no, delivery_date, place_chainage, remarks,
		    			     vehicle_challan_no,
		    			     status, created_by, created_on, submitted_by, submitted_on, revision_no)
		    			    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?, now(), ?, ?, 1)
		    			    """,
		    			    receiptId, dto.getProjectId(), dto.getSectionId(), dto.getContractId(),
		    			    dto.getSourceSupplier(), dto.getBatchLotNo(), dto.getInvoiceNo(),
		    			    dto.getDeliveryDate(), dto.getPlaceChainage(), dto.getRemarks(),
		    			    dto.getVehicleChallanNo(),
		    			    dto.getStatus(), userId,
		    			    isSubmit ? userId : null,
		    			    isSubmit ? new Timestamp(System.currentTimeMillis()) : null
		    			);
		    	} else {
			    	   jdbcTemplate.update("""
		    			    UPDATE material_receipt SET
		    			      project_id=?, section_id=?, contract_id=?, source_supplier=?,
		    			      batch_lot_no=?, invoice_no=?, delivery_date=?, place_chainage=?,
		    			      remarks=?, vehicle_challan_no=?, status=?,
		    			      submitted_by = CASE WHEN ? THEN ? ELSE submitted_by END,
		    			      submitted_on = CASE WHEN ? THEN now() ELSE submitted_on END,
		    			      revision_no  = CASE WHEN ? THEN revision_no + 1 ELSE revision_no END
		    			    WHERE receipt_id=?
		    			    """,
		    			    dto.getProjectId(), dto.getSectionId(), dto.getContractId(),
		    			    dto.getSourceSupplier(), dto.getBatchLotNo(), dto.getInvoiceNo(),
		    			    dto.getDeliveryDate(), dto.getPlaceChainage(), dto.getRemarks(),
		    			    dto.getVehicleChallanNo(), dto.getStatus(),
		    			    isSubmit, userId,
		    			    isSubmit, isResubmission,
		    			    receiptId
		    			);
		           jdbcTemplate.update("DELETE FROM material_receipt_item WHERE receipt_id=?", receiptId);
		           jdbcTemplate.update("DELETE FROM material_receipt_document WHERE receipt_id=?", receiptId);
		       }

		       for (ReceiptItemDto item : dto.getItems()) {
		    	   jdbcTemplate.update("""
		               INSERT INTO material_receipt_item
		               (receipt_id, material_code, grade_spec, size_type, unit, quantity, item_batch_lot_no, remarks)
		               VALUES (?,?,?,?,?,?,?,?)
		               """,
		               receiptId, item.getMaterialCode(), item.getGradeSpec(), item.getSizeType(),
		               item.getUnit(), item.getQuantity(), item.getItemBatchLotNo(), item.getRemarks()
		           );
		       }

		       if (dto.getDocuments() != null) {
		           for (ReceiptDocumentDto doc : dto.getDocuments()) {
		        	   jdbcTemplate.update("""
		                   INSERT INTO material_receipt_document
		                   (receipt_id, item_id, doc_type, file_path, uploaded_by, uploaded_on)
		                   VALUES (?,?,?,?,?, now())
		                   """,
		                   receiptId, doc.getItemId(), doc.getDocType(), doc.getFilePath(), userId
		               );
		           }
		       }

		       return receiptId;
		   }
		   
		   
		   public String getStatus(String receiptId) {
		        return jdbcTemplate.queryForObject(
		            "SELECT status FROM material_receipt WHERE receipt_id=?", String.class, receiptId);
		    }

		   public List<String> getMandatoryDocTypes(List<ReceiptItemDto> items) {
			    List<String> materialCodes = items.stream()
			            .map(ReceiptItemDto::getMaterialCode)
			            .distinct()
			            .toList();

			    if (materialCodes.isEmpty()) {
			        return List.of();
			    }

			    String inClause = materialCodes.stream().map(code -> "?").collect(Collectors.joining(","));
			    return jdbcTemplate.queryForList("""
			        SELECT DISTINCT doc_type FROM material_checklist_config
			        WHERE material_code IN (%s) AND is_mandatory = true
			        """.formatted(inClause), String.class, materialCodes.toArray());
			}
	    
		   private String generateReceiptId(MaterialReceiptDto dto) throws DataAccessException, ValidationException {
			    String contractShortName = jdbcTemplate.query(
			            "SELECT contract_short_name FROM contract WHERE contract_id = ?",
			            (rs, rowNum) -> rs.getString("contract_short_name"),
			            dto.getContractId())
			        .stream().findFirst()
			        .orElseThrow(() -> new ValidationException("Invalid contract selected."));

			    String materialCode = dto.getItems().get(0).getMaterialCode();

			    String prefix = contractShortName + "-" + materialCode + "-";
			    Integer maxSeq = jdbcTemplate.queryForObject("""
			        SELECT COALESCE(MAX(CAST(SUBSTRING(receipt_id FROM LENGTH(?)+1) AS INT)), 0)
			        FROM material_receipt WHERE receipt_id LIKE ?
			        """, Integer.class, prefix, prefix + "%");
			    return prefix + String.format("%04d", maxSeq + 1);
			}		    @Override
		    public String store(MultipartFile file) {
		        try {
		            String fileName = System.currentTimeMillis() + "_" + file.getOriginalFilename();
		            Path targetPath = Paths.get(CommonConstants.MATERIAL_RECEIPT, fileName);
		            Files.createDirectories(targetPath.getParent());
		            file.transferTo(targetPath.toFile());
		            return targetPath.toString();
		        } catch (IOException e) {
		            throw new RuntimeException("Failed to store file: " + file.getOriginalFilename(), e);
		        }
		    }


		    @Override
		    public void updateItemVerification(Integer itemId, BigDecimal verifiedQty, String remarks) {
		    	jdbcTemplate.update("""
		            UPDATE material_receipt_item
		            SET verified_quantity = ?, engineer_item_remarks = ?
		            WHERE item_id = ?
		            """,
		            verifiedQty, remarks, itemId
		        );
		    }



            @Override
           public int getRevisionNo(String receiptId) {
          Integer revNo = jdbcTemplate.queryForObject(
            "SELECT revision_no FROM material_receipt WHERE receipt_id=?", Integer.class, receiptId);
             return revNo != null ? revNo : 1;
         }


            @Override
            public void recordDecision(String receiptId, String status, String decision,
                                        String remarks, String engineerId, String engineerName, int roundNo) {

            	jdbcTemplate.update("""
                    UPDATE material_receipt SET
                      status = ?, engineer_id = ?, engineer_decision = ?,
                      engineer_remarks = ?, decision_on = now()
                    WHERE receipt_id = ?
                    """,
                    status, engineerId, decision, remarks, receiptId
                );

            	jdbcTemplate.update("""
                    INSERT INTO material_receipt_decision_history
                    (receipt_id, round_no, decision, remarks, decided_by, decided_by_name, decided_on)
                    VALUES (?,?,?,?,?,?, now())
                    """,
                    receiptId, roundNo, decision, remarks, engineerId, engineerName
                );
            }
			
            @Override
            public List<MaterialReceipt> getmaterialReceiptList(MaterialReceipt obj) throws Exception {
                List<MaterialReceipt> objsList = null;
                try {
                    String qry = "select mr.receipt_id, mr.project_id, p.project_name, "
                            + "mr.section_id, s.section as section_name, "
                            + "mr.contract_id, c.contract_short_name, "
                            + "mr.source_supplier, mr.batch_lot_no, mr.invoice_no, "
                            + "mr.delivery_date, mr.status, mr.created_by, "
                            + "m.material_name, mri.quantity, mri.unit, "
                            + "TO_CHAR(mr.created_on,'dd-MM-yyyy') as created_on "
                            + "from material_receipt mr "
                            + "left join project p on mr.project_id = p.project_id "
                            + "left join block_section s on mr.section_id = s.id "
                            + "left join contract c on mr.contract_id = c.contract_id "
                            + "left join material_receipt_item mri on mr.receipt_id = mri.receipt_id "
                            + "left join material_master m on mri.material_code = m.material_code "
                            + "where mr.receipt_id is not null ";

                    int arrSize = 0;

                    if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id())) {
                        qry = qry + " and mr.project_id = ? ";
                        arrSize++;
                    }
                    if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getSection_id())) {
                        qry = qry + " and mr.section_id = ? ";
                        arrSize++;
                    }
                    if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id())) {
                        qry = qry + " and mr.contract_id = ? ";
                        arrSize++;
                    }
                    if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStatus())) {
                        qry = qry + " and mr.status = ? ";
                        arrSize++;
                    }

                    // ---- ROLE-BASED RESTRICTION (same pattern as contractList) ----
                    if (!StringUtils.isEmpty(obj) && !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
                        qry = qry + " and (mr.created_by = ? or "
                                + "mr.contract_id in (select contract_id_fk from contract_executive where executive_user_id_fk = ? group by contract_id_fk) "
                                + ") ";
                        arrSize++;
                        arrSize++;
                    }

                    qry = qry + " order by mr.created_on desc ";

                    Object[] pValues = new Object[arrSize];
                    int i = 0;

                    if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id())) {
                        pValues[i++] = obj.getProject_id();
                    }
                    if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getSection_id())) {
                        pValues[i++] = obj.getSection_id();
                    }
                    if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id())) {
                        pValues[i++] = obj.getContract_id();
                    }
                    if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStatus())) {
                        pValues[i++] = obj.getStatus();
                    }
                    if (!StringUtils.isEmpty(obj) && !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
                        pValues[i++] = obj.getUser_id();
                        pValues[i++] = obj.getUser_id();
                    }

                    objsList = jdbcTemplate.query(qry, pValues, new BeanPropertyRowMapper<MaterialReceipt>(MaterialReceipt.class));

                } catch (Exception e) {
                    e.printStackTrace();
                    throw new Exception(e);
                }
                return objsList;
            }
}
