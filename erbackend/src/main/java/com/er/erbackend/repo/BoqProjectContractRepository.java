package com.er.erbackend.repo;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import com.er.erbackend.DTO.BoqContractDocumentGroupResponseDTO;

@Repository
public class BoqProjectContractRepository {

	@Autowired
	private JdbcTemplate jdbcTemplate;

	public BoqContractDocumentGroupResponseDTO getProjectContractDetails(String projectId, String contractId)
			throws Exception {

		String sql = "SELECT " + "p.project_id AS project_id, " + "p.project_name AS project_name, "
				+ "c.contract_id AS contract_id, " + "c.contract_short_name AS contract_short_name "
				+ "FROM dbo.project p " + "INNER JOIN dbo.contract c " + "ON c.project_id_fk = p.project_id "
				+ "WHERE p.project_id = ? " + "AND c.contract_id = ?";

		try {

			List<BoqContractDocumentGroupResponseDTO> result = jdbcTemplate.query(sql, (rs, rowNum) -> {

				BoqContractDocumentGroupResponseDTO dto = new BoqContractDocumentGroupResponseDTO();

				dto.setProjectId(rs.getString("project_id"));
				dto.setProjectName(rs.getString("project_name"));
				dto.setContractId(rs.getString("contract_id"));
				dto.setContractShortName(rs.getString("contract_short_name"));

				return dto;

			}, projectId, contractId);

			if (result.isEmpty()) {
				return null;
			}

			return result.get(0);

		} catch (Exception e) {
			 e.printStackTrace();
			throw new Exception("Failed to fetch project and contract details", e);
		}
	}
}
