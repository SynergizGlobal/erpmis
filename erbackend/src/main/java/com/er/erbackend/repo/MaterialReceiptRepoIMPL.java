package com.er.erbackend.repo;


import java.io.IOException;
import java.math.BigDecimal;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataAccessException;
import org.springframework.jdbc.core.BeanPropertyRowMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import com.er.erbackend.DTO.FilterOptionsResponse;
import com.er.erbackend.DTO.MaterialDocumentDTO;
import com.er.erbackend.DTO.MaterialDropdownDTO;
import com.er.erbackend.DTO.MaterialReceipt;
import com.er.erbackend.DTO.MaterialReceiptDto;
import com.er.erbackend.DTO.MaterialReceiptItemTestInfo;
import com.er.erbackend.DTO.MaterialReceiptStatus;
import com.er.erbackend.DTO.MaterialReceiptViewDTO;
import com.er.erbackend.DTO.PagedResponse;
import com.er.erbackend.DTO.ProjectDropdownDTO;
import com.er.erbackend.DTO.QualityInspectionRequestDTO;
import com.er.erbackend.DTO.ReceiptDocumentDto;
import com.er.erbackend.DTO.ReceiptDocumentViewDTO;
import com.er.erbackend.DTO.ReceiptItemDto;
import com.er.erbackend.DTO.ReceiptItemViewDTO;
import com.er.erbackend.DTO.ReferenceItem;
import com.er.erbackend.DTO.SectionDropdownDTO;
import com.er.erbackend.common.CommonConstants;
import com.er.erbackend.dms.dto.ContractDTO;
import com.er.erbackend.rfi.dto.TestDropdownDTO;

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
		       boolean isSubmit = MaterialReceiptStatus.PENDING_REVIEW.equals(dto.getStatus());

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

		           // New receipt — every item is genuinely new, no prior decisions to preserve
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

		           // ---- ITEMS: selective update — only reset the decision on items the contractor actually changed ----
		           List<Map<String, Object>> existingItems = jdbcTemplate.queryForList(
		                   "SELECT item_id, material_code, grade_spec, size_type, unit, quantity, item_batch_lot_no, remarks "
		                 + "FROM material_receipt_item WHERE receipt_id = ?", receiptId);

		           Map<Integer, Map<String, Object>> existingById = existingItems.stream()
		                   .collect(Collectors.toMap(m -> (Integer) m.get("item_id"), m -> m));

		           Set<Integer> incomingItemIds = new HashSet<>();

		           for (ReceiptItemDto item : dto.getItems()) {
		               if (item.getItemId() != null && existingById.containsKey(item.getItemId())) {
		                   incomingItemIds.add(item.getItemId());
		                   Map<String, Object> existing = existingById.get(item.getItemId());

		                   boolean changed =
		                           !Objects.equals(item.getMaterialCode(), existing.get("material_code")) ||
		                           !Objects.equals(item.getGradeSpec(), existing.get("grade_spec")) ||
		                           !Objects.equals(item.getSizeType(), existing.get("size_type")) ||
		                           !Objects.equals(item.getUnit(), existing.get("unit")) ||
		                           quantityChanged(item.getQuantity(), (BigDecimal) existing.get("quantity")) ||
		                           !Objects.equals(item.getItemBatchLotNo(), existing.get("item_batch_lot_no")) ||
		                           !Objects.equals(item.getRemarks(), existing.get("remarks"));

		                   if (changed) {
		                       // Contractor corrected this item — clear its prior decision, it needs re-review
		                       jdbcTemplate.update("""
		                               UPDATE material_receipt_item
		                               SET material_code=?, grade_spec=?, size_type=?, unit=?, quantity=?,
		                                   item_batch_lot_no=?, remarks=?,
		                                   verified_quantity=NULL, engineer_item_remarks=NULL, item_decision=NULL
		                               WHERE item_id=?
		                               """,
		                               item.getMaterialCode(), item.getGradeSpec(), item.getSizeType(), item.getUnit(),
		                               item.getQuantity(), item.getItemBatchLotNo(), item.getRemarks(), item.getItemId()
		                       );
		                   }
		                   // else: untouched — leave the row as-is, existing verified_quantity/item_decision preserved

		               } else {
		                   // New item added during correction — no prior decision to preserve
		                   jdbcTemplate.update("""
		                           INSERT INTO material_receipt_item
		                           (receipt_id, material_code, grade_spec, size_type, unit, quantity, item_batch_lot_no, remarks)
		                           VALUES (?,?,?,?,?,?,?,?)
		                           """,
		                           receiptId, item.getMaterialCode(), item.getGradeSpec(), item.getSizeType(),
		                           item.getUnit(), item.getQuantity(), item.getItemBatchLotNo(), item.getRemarks()
		                   );
		               }
		           }

		           // Item removed by the contractor during correction
		           for (Integer existingItemId : existingById.keySet()) {
		               if (!incomingItemIds.contains(existingItemId)) {
		                   jdbcTemplate.update("DELETE FROM material_receipt_item WHERE item_id = ?", existingItemId);
		               }
		           }

		           // documents: NO blanket delete — handled entry-by-entry below (unchanged)
		       }

		       if (dto.getDocuments() != null) {
		           for (ReceiptDocumentDto doc : dto.getDocuments()) {

		               if (doc.getDocId() != null && doc.isHasNewFile()) {
		                   // REPLACE — existing document, new file uploaded in its place
		                   String oldPath = jdbcTemplate.query(
		                           "SELECT file_path FROM material_receipt_document WHERE doc_id = ?",
		                           (rs, rn) -> rs.getString("file_path"), doc.getDocId())
		                       .stream().findFirst().orElse(null);

		                   jdbcTemplate.update("""
		                           UPDATE material_receipt_document
		                           SET file_path = ?, doc_type = ?, uploaded_by = ?, uploaded_on = now()
		                           WHERE doc_id = ?
		                           """,
		                           doc.getFilePath(), doc.getDocType(), userId, doc.getDocId()
		                   );

		                   deleteFileQuietly(oldPath);

		               } else if (doc.getDocId() != null) {
		                   // KEEP — existing document, no new file → untouched
		                   continue;

		               } else if (doc.getFilePath() != null) {
		                   // NEW — no docId, has a file → insert
		                   jdbcTemplate.update("""
		                           INSERT INTO material_receipt_document
		                           (receipt_id, item_id, doc_type, file_path, uploaded_by, uploaded_on)
		                           VALUES (?,?,?,?,?, now())
		                           """,
		                           receiptId, doc.getItemId(), doc.getDocType(), doc.getFilePath(), userId
		                   );
		               }
		           }
		       }

		       return receiptId;
		   }

		   private boolean quantityChanged(BigDecimal a, BigDecimal b) {
		       if (a == null && b == null) return false;
		       if (a == null || b == null) return true;
		       return a.compareTo(b) != 0;
		   }

		   private void deleteFileQuietly(String filePath) {
		       if (filePath == null) return;
		       try {
		           Files.deleteIfExists(Paths.get(filePath));
		       } catch (IOException e) {
		           e.printStackTrace(); // don't fail the whole save over a leftover file on disk
		       }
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
			    String contractorShortCode = jdbcTemplate.query("""
			            SELECT co.contractor_short_code
			            FROM contract c
			            JOIN contractor co ON co.contractor_id = c.contractor_id_fk
			            WHERE c.contract_id = ?
			            """,
			            (rs, rowNum) -> rs.getString("contractor_short_code"),
			            dto.getContractId())
			        .stream().findFirst()
			        .orElseThrow(() -> new ValidationException("Invalid contract selected — contractor not found."));

			    String materialCode = dto.getItems().get(0).getMaterialCode();

			    String prefix = contractorShortCode + "-" + materialCode + "-";
			    Integer maxSeq = jdbcTemplate.queryForObject("""
			        SELECT COALESCE(MAX(CAST(SUBSTRING(receipt_id FROM LENGTH(?)+1) AS INT)), 0)
			        FROM material_receipt WHERE receipt_id LIKE ?
			        """, Integer.class, prefix, prefix + "%");
			    return prefix + String.format("%04d", maxSeq + 1);
			}
		   
		    @Override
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


			public void updateItemVerification(Integer itemId, BigDecimal verifiedQty, String remarks,
					String itemDecision) {
				jdbcTemplate.update("""
						UPDATE material_receipt_item
						SET verified_quantity = ?, engineer_item_remarks = ?, item_decision = ?
						WHERE item_id = ?
						""", verifiedQty, remarks, itemDecision, itemId);
			}

			@Override
			public int getRevisionNo(String receiptId) {
				Integer revNo = jdbcTemplate.queryForObject(
						"SELECT revision_no FROM material_receipt WHERE receipt_id=?", Integer.class, receiptId);
				return revNo != null ? revNo : 1;
			}

			public void recordDecision(String receiptId, String status, String action, String remarks,
					String engineerId, String engineerName) {

				jdbcTemplate.update("""
						UPDATE material_receipt SET
						  status = ?, engineer_id = ?, engineer_decision = ?,
						  engineer_remarks = ?, decision_on = now()
						WHERE receipt_id = ?
						""", status, engineerId, action, remarks, receiptId);

				int roundNo = getRevisionNo(receiptId);
				jdbcTemplate.update("""
						INSERT INTO material_receipt_decision_history
						(receipt_id, round_no, decision, remarks, decided_by, decided_by_name, decided_on)
						VALUES (?,?,?,?,?,?, now())
						""", receiptId, roundNo, status, remarks, engineerId, engineerName);
			}

			@Override
			public PagedResponse<MaterialReceipt> getmaterialReceiptList(MaterialReceipt obj) throws Exception {
			    try {
			        String baseFrom = "from material_receipt mr "
			                + "left join project p on mr.project_id = p.project_id "
			                + "left join block_section s on mr.section_id = s.id "
			                + "left join contract c on mr.contract_id = c.contract_id "
			                + "left join material_receipt_item mri on mr.receipt_id = mri.receipt_id "
			                + "left join material_master m on mri.material_code = m.material_code ";

			        StringBuilder whereSql = new StringBuilder(" where mr.receipt_id is not null ");
			        List<Object> params = new ArrayList<>();

			        if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id())) {
			            whereSql.append(" and mr.project_id = ? ");
			            params.add(obj.getProject_id());
			        }
			        if (!StringUtils.isEmpty(obj) && obj.getSection_id() != null) {
			            whereSql.append(" and mr.section_id = ? ");
			            params.add(obj.getSection_id());
			        }
			        if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id())) {
			            whereSql.append(" and mr.contract_id = ? ");
			            params.add(obj.getContract_id());
			        }
			        if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getMaterial_name())) {
			            whereSql.append(" and m.material_name = ? ");
			            params.add(obj.getMaterial_name());
			        }
			        if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStatus())) {
			            whereSql.append(" and COALESCE(mri.item_decision, mr.status) = ? ");
			            params.add(obj.getStatus());
			        }
			        if (!StringUtils.isEmpty(obj) && obj.getDelivery_date_from() != null && obj.getDelivery_date_to() != null) {
			            whereSql.append(" and mr.delivery_date between ? and ? ");
			            params.add(java.sql.Date.valueOf(obj.getDelivery_date_from()));
			            params.add(java.sql.Date.valueOf(obj.getDelivery_date_to()));
			        } else if (!StringUtils.isEmpty(obj) && obj.getDelivery_date_from() != null) {
			            whereSql.append(" and mr.delivery_date >= ? ");
			            params.add(java.sql.Date.valueOf(obj.getDelivery_date_from()));
			        } else if (!StringUtils.isEmpty(obj) && obj.getDelivery_date_to() != null) {
			            whereSql.append(" and mr.delivery_date <= ? ");
			            params.add(java.sql.Date.valueOf(obj.getDelivery_date_to()));
			        }
			        if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getSearch())) {
			            String like = "%" + obj.getSearch().trim() + "%";
			            whereSql.append(" and (mr.receipt_id ILIKE ? or p.project_name ILIKE ? or s.section ILIKE ? "
			                    + "or c.contract_short_name ILIKE ? or mr.source_supplier ILIKE ? "
			                    + "or mr.batch_lot_no ILIKE ? or mr.invoice_no ILIKE ? or mr.status ILIKE ? "
			                    + "or m.material_name ILIKE ? or mri.unit ILIKE ? or mri.quantity::text ILIKE ?) ");
			            for (int k = 0; k < 11; k++) {
			                params.add(like);
			            }
			        }
			        if (!StringUtils.isEmpty(obj) && !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
			            whereSql.append(" and (mr.created_by = ? or "
			                    + "mr.contract_id in (select contract_id_fk from contract_executive where executive_user_id_fk = ? group by contract_id_fk) "
			                    + ") ");
			            params.add(obj.getUser_id());
			            params.add(obj.getUser_id());
			        }

			        String groupBy = " group by mr.receipt_id, mr.project_id, p.project_name, "
			                + "mr.section_id, s.section, mr.contract_id, c.contract_short_name, "
			                + "mr.source_supplier, mr.invoice_no, mr.delivery_date, mr.created_by, "
			                + "mr.created_on, m.material_name, mri.unit ";

			        // ---- TOTAL COUNT (same filters + grouping, counted via subquery) ----
			        String countQry = "select count(*) from ( select 1 " + baseFrom + whereSql + groupBy + " ) grouped_rows";
			        Long totalRecords = jdbcTemplate.queryForObject(countQry, params.toArray(), Long.class);

			        // ---- PAGINATION ----
			        int page = (!StringUtils.isEmpty(obj) && obj.getPage() != null && obj.getPage() > 0) ? obj.getPage() : 1;
			        int pageSize = (!StringUtils.isEmpty(obj) && obj.getPageSize() != null && obj.getPageSize() > 0) ? obj.getPageSize() : 10;
			        int offset = (page - 1) * pageSize;

			        String dataQry = "select mr.receipt_id, mr.project_id, p.project_name, "
			                + "mr.section_id, s.section as section_name, "
			                + "mr.contract_id, c.contract_short_name, "
			                + "mr.source_supplier, "
			                + "MIN(COALESCE(mri.item_batch_lot_no, mr.batch_lot_no)) as batch_lot_no, "
			                + "mr.invoice_no, "
			                + "mr.delivery_date, mr.created_by, "
			                + "m.material_name, "
			                + "SUM(mri.quantity) as quantity, "
			                + "mri.unit, "
			                + "CASE "
			                + "  WHEN bool_or(COALESCE(mri.item_decision, mr.status) = 'REJECTED') THEN 'REJECTED' "
			                + "  WHEN bool_or(COALESCE(mri.item_decision, mr.status) = 'PARTIALLY_ACCEPTED') THEN 'PARTIALLY_ACCEPTED' "
			                + "  WHEN bool_and(COALESCE(mri.item_decision, mr.status) = 'ACCEPTED') THEN 'ACCEPTED' "
			                + "  ELSE MIN(COALESCE(mri.item_decision, mr.status)) "
			                + "END as status, "
			                + "TO_CHAR(mr.created_on,'dd-MM-yyyy') as created_on "
			                + baseFrom + whereSql + groupBy
			                + " order by mr.created_on desc "
			                + " limit ? offset ? ";

			        List<Object> dataParams = new ArrayList<>(params);
			        dataParams.add(pageSize);
			        dataParams.add(offset);

			        List<MaterialReceipt> objsList = jdbcTemplate.query(
			                dataQry, dataParams.toArray(), new BeanPropertyRowMapper<>(MaterialReceipt.class));

			        PagedResponse<MaterialReceipt> response = new PagedResponse<>();
			        response.setData(objsList);
			        response.setTotalRecords(totalRecords == null ? 0 : totalRecords);
			        response.setCurrentPage(page);
			        response.setPageSize(pageSize);
			        response.setTotalPages((int) Math.ceil(response.getTotalRecords() / (double) pageSize));

			        return response;

			    } catch (Exception e) {
			        e.printStackTrace();
			        throw new Exception(e);
			    }
			}


            public FilterOptionsResponse getFilterOptions(MaterialReceipt obj) throws Exception {
                try {
                    String baseFrom = "from material_receipt mr "
                            + "left join project p on mr.project_id = p.project_id "
                            + "left join block_section s on mr.section_id = s.id "
                            + "left join contract c on mr.contract_id = c.contract_id "
                            + "left join material_receipt_item mri on mr.receipt_id = mri.receipt_id "
                            + "left join material_master m on mri.material_code = m.material_code ";

                    // Base WHERE — role restriction only, shared by everything
                    StringBuilder roleWhere = new StringBuilder(" where mr.receipt_id is not null ");
                    List<Object> roleParams = new ArrayList<>();
                    if (!StringUtils.isEmpty(obj) && !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
                        roleWhere.append(" and (mr.created_by = ? or "
                                + "mr.contract_id in (select contract_id_fk from contract_executive where executive_user_id_fk = ? group by contract_id_fk) "
                                + ") ");
                        roleParams.add(obj.getUser_id());
                        roleParams.add(obj.getUser_id());
                    }

                    // ---- PROJECTS: apply section/contract/material filters, but NOT project_id itself ----
                    StringBuilder projectWhere = new StringBuilder(roleWhere);
                    List<Object> projectParams = new ArrayList<>(roleParams);
                    if (!StringUtils.isEmpty(obj) && obj.getSection_id() != null) {
                        projectWhere.append(" and mr.section_id = ? ");
                        projectParams.add(obj.getSection_id());
                    }
                    if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id())) {
                        projectWhere.append(" and mr.contract_id = ? ");
                        projectParams.add(obj.getContract_id());
                    }
                    if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getMaterial_name())) {
                        projectWhere.append(" and m.material_name = ? ");
                        projectParams.add(obj.getMaterial_name());
                    }
                    List<Map<String, Object>> projects = jdbcTemplate.queryForList(
                            "select distinct mr.project_id as id, p.project_name as name "
                                    + baseFrom + projectWhere + " order by p.project_name",
                            projectParams.toArray());

                    // ---- SECTIONS: apply project/contract/material filters, but NOT section_id itself ----
                    StringBuilder sectionWhere = new StringBuilder(roleWhere);
                    List<Object> sectionParams = new ArrayList<>(roleParams);
                    if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id())) {
                        sectionWhere.append(" and mr.project_id = ? ");
                        sectionParams.add(obj.getProject_id());
                    }
                    if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id())) {
                        sectionWhere.append(" and mr.contract_id = ? ");
                        sectionParams.add(obj.getContract_id());
                    }
                    if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getMaterial_name())) {
                        sectionWhere.append(" and m.material_name = ? ");
                        sectionParams.add(obj.getMaterial_name());
                    }
                    List<Map<String, Object>> sections = jdbcTemplate.queryForList(
                            "select distinct mr.section_id as id, s.section as name "
                                    + baseFrom + sectionWhere + " order by s.section",
                            sectionParams.toArray());

                    // ---- CONTRACTS: apply project/section/material filters, but NOT contract_id itself ----
                    StringBuilder contractWhere = new StringBuilder(roleWhere);
                    List<Object> contractParams = new ArrayList<>(roleParams);
                    if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id())) {
                        contractWhere.append(" and mr.project_id = ? ");
                        contractParams.add(obj.getProject_id());
                    }
                    if (!StringUtils.isEmpty(obj) && obj.getSection_id() != null) {
                        contractWhere.append(" and mr.section_id = ? ");
                        contractParams.add(obj.getSection_id());
                    }
                    if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getMaterial_name())) {
                        contractWhere.append(" and m.material_name = ? ");
                        contractParams.add(obj.getMaterial_name());
                    }
                    List<Map<String, Object>> contracts = jdbcTemplate.queryForList(
                            "select distinct mr.contract_id as id, c.contract_short_name as name "
                                    + baseFrom + contractWhere + " order by c.contract_short_name",
                            contractParams.toArray());

                    // ---- MATERIALS: apply project/section/contract filters, but NOT material itself ----
                    StringBuilder materialWhere = new StringBuilder(roleWhere);
                    List<Object> materialParams = new ArrayList<>(roleParams);
                    if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id())) {
                        materialWhere.append(" and mr.project_id = ? ");
                        materialParams.add(obj.getProject_id());
                    }
                    if (!StringUtils.isEmpty(obj) && obj.getSection_id() != null) {
                        materialWhere.append(" and mr.section_id = ? ");
                        materialParams.add(obj.getSection_id());
                    }
                    if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id())) {
                        materialWhere.append(" and mr.contract_id = ? ");
                        materialParams.add(obj.getContract_id());
                    }
                    materialWhere.append(" and m.material_name is not null ");
                    List<Map<String, Object>> materials = jdbcTemplate.queryForList(
                            "select distinct m.material_code as id, m.material_name as name "
                                    + baseFrom + materialWhere + " order by m.material_name",
                            materialParams.toArray());

                    return new FilterOptionsResponse(projects, sections, contracts, materials);

                } catch (Exception e) {
                    e.printStackTrace();
                    throw new Exception(e);
                }
            }
            public MaterialReceiptViewDTO getReceiptHeader(String receiptId) {
                List<MaterialReceiptViewDTO> result = jdbcTemplate.query("""
                    SELECT mr.receipt_id, mr.project_id, p.project_name,
                           mr.section_id, s.section as section_name,
                           mr.contract_id, c.contract_short_name,
                           mr.source_supplier, mr.batch_lot_no, mr.invoice_no,
                           mr.delivery_date, mr.place_chainage, mr.remarks, mr.vehicle_challan_no,
                           mr.status, mr.created_by, TO_CHAR(mr.created_on,'dd-MM-yyyy HH24:MI') as created_on,
                           mr.submitted_by, TO_CHAR(mr.submitted_on,'dd-MM-yyyy HH24:MI') as submitted_on,
                           mr.engineer_id, mr.engineer_decision, mr.engineer_remarks,
                           TO_CHAR(mr.decision_on,'dd-MM-yyyy HH24:MI') as decision_on,
                           mr.revision_no
                    FROM material_receipt mr
                    LEFT JOIN project p ON p.project_id = mr.project_id
                    LEFT JOIN block_section s ON s.id = mr.section_id
                    LEFT JOIN contract c ON c.contract_id = mr.contract_id
                    WHERE mr.receipt_id = ?
                    """,
                    (rs, rowNum) -> mapHeaderRow(rs),
                    receiptId
                );
                return result.isEmpty() ? null : result.get(0);
            }

			public boolean checkReceiptAccess(String receiptId, String userId, String userRoleCode) {
			    boolean hasAccess = false;
			    try {
			        if (!StringUtils.isEmpty(userRoleCode) && CommonConstants.ROLE_CODE_IT_ADMIN.equals(userRoleCode)) {
			            // IT Admin — no restriction, always has access
			            return true;
			        }

			        String qry = "select count(*) from material_receipt mr "
			                + "where mr.receipt_id = ? "
			                + "and (mr.created_by = ? or "
			                + "mr.contract_id in (select contract_id_fk from contract_executive where executive_user_id_fk = ?)) ";

			        Object[] pValues = new Object[] { receiptId, userId, userId };

			        Integer count = jdbcTemplate.queryForObject(qry, Integer.class, pValues);
			        hasAccess = (count != null && count > 0);

			    } catch (Exception e) {
			        e.printStackTrace();
			        hasAccess = false;
			    }
			    return hasAccess;
			}

			public List<ReceiptItemViewDTO> getReceiptItems(String receiptId) {
			    return jdbcTemplate.query("""
			        SELECT ri.item_id, ri.material_code, mm.material_name,
			               ri.grade_spec, ri.size_type, ri.unit, ri.quantity,
			               ri.item_batch_lot_no, ri.remarks,
			               ri.verified_quantity, ri.engineer_item_remarks, ri.item_decision
			        FROM material_receipt_item ri
			        LEFT JOIN material_master mm ON mm.material_code = ri.material_code
			        WHERE ri.receipt_id = ?
			        ORDER BY ri.item_id
			        """,
			        (rs, rowNum) -> mapItemRow(rs),
			        receiptId
			    );
			}

			private ReceiptItemViewDTO mapItemRow(ResultSet rs) throws SQLException {
			    ReceiptItemViewDTO dto = new ReceiptItemViewDTO();
			    dto.setItemId(rs.getInt("item_id"));
			    dto.setMaterialCode(rs.getString("material_code"));
			    dto.setMaterialName(rs.getString("material_name"));
			    dto.setGradeSpec(rs.getString("grade_spec"));
			    dto.setSizeType(rs.getString("size_type"));
			    dto.setUnit(rs.getString("unit"));
			    dto.setQuantity(rs.getBigDecimal("quantity"));
			    dto.setItemBatchLotNo(rs.getString("item_batch_lot_no"));
			    dto.setRemarks(rs.getString("remarks"));
			    dto.setVerifiedQuantity(rs.getBigDecimal("verified_quantity"));
			    dto.setEngineerItemRemarks(rs.getString("engineer_item_remarks"));
			    dto.setItemDecision(rs.getString("item_decision"));   // ← new
			    return dto;
			}
			
			public List<ReceiptDocumentViewDTO> getReceiptDocuments(String receiptId) {
				return jdbcTemplate.query("""
						SELECT doc_id, item_id, doc_type, file_path, uploaded_by,
						       TO_CHAR(uploaded_on,'dd-MM-yyyy HH24:MI') as uploaded_on
						FROM material_receipt_document
						WHERE receipt_id = ?
						ORDER BY doc_id
						""", (rs, rowNum) -> mapDocumentRow(rs), receiptId);
			}

			private MaterialReceiptViewDTO mapHeaderRow(ResultSet rs) throws SQLException {
				MaterialReceiptViewDTO dto = new MaterialReceiptViewDTO();
				dto.setReceiptId(rs.getString("receipt_id"));
				dto.setProjectId(rs.getString("project_id"));
				dto.setProjectName(rs.getString("project_name"));
				dto.setSectionId(rs.getString("section_id"));
				dto.setSectionName(rs.getString("section_name"));
				dto.setContractId(rs.getString("contract_id"));
				dto.setContractShortName(rs.getString("contract_short_name"));
				dto.setSourceSupplier(rs.getString("source_supplier"));
				dto.setBatchLotNo(rs.getString("batch_lot_no"));
				dto.setInvoiceNo(rs.getString("invoice_no"));
				dto.setDeliveryDate(
						rs.getDate("delivery_date") != null ? rs.getDate("delivery_date").toLocalDate() : null);
				dto.setPlaceChainage(rs.getString("place_chainage"));
				dto.setRemarks(rs.getString("remarks"));
				dto.setVehicleChallanNo(rs.getString("vehicle_challan_no"));
				dto.setStatus(rs.getString("status"));
				dto.setCreatedBy(rs.getString("created_by"));
				dto.setCreatedOn(rs.getString("created_on"));
				dto.setSubmittedBy(rs.getString("submitted_by"));
				dto.setSubmittedOn(rs.getString("submitted_on"));
				dto.setEngineerId(rs.getString("engineer_id"));
				dto.setEngineerDecision(rs.getString("engineer_decision"));
				dto.setEngineerRemarks(rs.getString("engineer_remarks"));
				dto.setDecisionOn(rs.getString("decision_on"));
				dto.setRevisionNo(rs.getInt("revision_no"));
				return dto;
			}

		
			private ReceiptDocumentViewDTO mapDocumentRow(ResultSet rs) throws SQLException {
			    ReceiptDocumentViewDTO dto = new ReceiptDocumentViewDTO();
			    dto.setDocId(rs.getInt("doc_id"));
			    dto.setItemId(rs.getObject("item_id") != null ? rs.getInt("item_id") : null);
			    dto.setDocType(rs.getString("doc_type"));
			    String filePath = rs.getString("file_path");
			    if (filePath != null) {
			        // extract just the filename from the full stored path
			        String fileName = Paths.get(filePath).getFileName().toString();
			        dto.setFileName(fileName);
			        dto.setDownloadUrl("/material-receipt/download-document/" + rs.getInt("doc_id"));
			    }
			    dto.setUploadedBy(rs.getString("uploaded_by"));
			    dto.setUploadedOn(rs.getString("uploaded_on"));
			    return dto;
			}


			@Override
			public String getDocumentFilePath(Integer docId) {
			    return jdbcTemplate.query("SELECT file_path FROM material_receipt_document WHERE doc_id = ?",
			            (rs, rowNum) -> rs.getString("file_path"), docId)
			        .stream().findFirst().orElse(null);
			}
			
			@Override
			public MaterialReceiptItemTestInfo getItemInfoForTestGeneration(Integer itemId) {
			    String sql = """
			            select mr.project_id, mr.section_id, mr.contract_id,
			                   mri.material_code, m.material_name,
			                   COALESCE(mri.item_batch_lot_no, mr.batch_lot_no) as batch_lot_no
			            from material_receipt_item mri
			            join material_receipt mr on mri.receipt_id = mr.receipt_id
			            left join material_master m on mri.material_code = m.material_code
			            where mri.item_id = ?
			            """;
			    return jdbcTemplate.queryForObject(sql, new BeanPropertyRowMapper<>(MaterialReceiptItemTestInfo.class), itemId);
			}

			@Override
			public List<TestDropdownDTO> getTestsByMaterial(String materialCode) {
				
        String sql = "SELECT id, test_name, test_method_standard "
               + "FROM quality_test_master "
               + "WHERE material_code = ? "
               + "ORDER BY test_name";

       return jdbcTemplate.query(sql, (rs, rowNum) ->
        new TestDropdownDTO(
            rs.getLong("id"),
            rs.getString("test_name"),
            rs.getString("test_method_standard")
        ),
        materialCode
    );
}
}
