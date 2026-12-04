package com.er.erbackend.rfi.repository;


import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.er.erbackend.entity.Contract;
import com.er.erbackend.rfi.dto.AllowedContractDTO;
import com.er.erbackend.rfi.dto.ContractDropdownDTO;
import com.er.erbackend.rfi.dto.ContractInfoProjection;

public interface RfiContractRepository extends JpaRepository<Contract, String> {

    @Query(value = """
            SELECT DISTINCT 
                c.contract_short_name AS contractShortName,
                c.contract_id  AS contractIdFk,
                c.dy_hod_user_id_fk AS dyHodUserId
            FROM p6_activities a
            LEFT JOIN structure s 
                ON s.structure_id = a.structure_id_fk
            LEFT OUTER JOIN contract c 
                ON a.contract_id_fk = c.contract_id
            LEFT OUTER JOIN contract_executive c1 
                ON c1.contract_id_fk = c.contract_id
            WHERE c.project_id_fk IS NOT NULL
              AND a.contract_id_fk IS NOT NULL
              AND (:projectId IS NULL OR c.project_id_fk = :projectId)
            """, nativeQuery = true)
    List<ContractInfoProjection> findContractInfoByProjectId(@Param("projectId") String projectId);

    @Query(value = "SELECT contract_id FROM contract WHERE contract_short_name = :shortName", nativeQuery = true)
    String findContractIdByShortName(@Param("shortName") String shortName);

    @Query("SELECT c.contractId FROM Contract c WHERE c.dyHodUserIdFk = :userId")
    List<AllowedContractDTO> findContractIdsByDyHodUserId(@Param("userId") String userId);

    @Query("SELECT c.contractId FROM Contract c WHERE c.contractorIdFk = :contractorId")
    List<String> findContractIdsByContractorId(@Param("contractorId") String contractorId);

    @Query(value = """
            SELECT DISTINCT
                c.contract_short_name AS contractShortName,
                TRIM(c.contract_id::text) AS contractIdFk,
				TRIM(c.project_id_fk::text) AS projectId,
                us.designation AS designation
            FROM contract c
            LEFT JOIN project p 
                ON c.project_id_fk = p.project_id
            LEFT JOIN contractor cr 
                ON c.contractor_id_fk = cr.contractor_id
            LEFT JOIN department d1 
                ON c.contract_department = d1.department
            LEFT JOIN "user" u 
                ON c.hod_user_id_fk = u.user_id
            LEFT JOIN department hoddt 
                ON u.department_fk = hoddt.department
            LEFT JOIN "user" us 
                ON c.dy_hod_user_id_fk = us.user_id
            LEFT JOIN contract_executive ce 
                ON c.contract_id = ce.contract_id_fk
            LEFT JOIN contractexecutives ce1 
                ON ce1.project_id_fk = c.project_id_fk
            LEFT JOIN department dt 
                ON ce.department_id_fk = dt.department
            WHERE c.contract_id IS NOT NULL
              AND (
                  c.contractor_id_fk = :contractorId
                  OR c.hod_user_id_fk = :userId
                  OR c.dy_hod_user_id_fk = :userId
                  OR c.contract_id IN (
                      SELECT contract_id_fk
                      FROM contract_executive
                      WHERE executive_user_id_fk = :userId
                  )
                  OR c.contract_id IN (
                      SELECT c2.contract_id
                      FROM contractexecutives ce2
                      INNER JOIN project p2 
                          ON p2.project_id = ce2.project_id_fk
                      INNER JOIN contract c2 
                          ON c2.project_id_fk = p2.project_id
                      WHERE ce2.executive_user_id_fk = :userId
                  )
              )
            """, nativeQuery = true)
    List<ContractDropdownDTO> findAllowedContractShortNames(
            @Param("userId") String userId,
            @Param("contractorId") String contractorId);



	@Query("SELECT c.contractId FROM Contract c")
	List<AllowedContractDTO> findAllContractIds();

	@Query(value = """
		    SELECT 
		        c.contract_short_name AS contractShortName,
		        TRIM(c.contract_id) AS contractIdFk,
		        u.designation AS designation
		    FROM contract c
		    LEFT JOIN "user" u ON c.dy_hod_user_id_fk = u.user_id
		""", nativeQuery = true)
		List<ContractDropdownDTO> findAllContractShortNames();


	@Query(value = """
		    SELECT DISTINCT 
		        TRIM(c.contract_id) AS contractId,
		        ISNULL(u.designation, '') AS designation
		    FROM contract c
		    LEFT JOIN "user" u ON c.dy_hod_user_id_fk = u.user_id
		    WHERE c.contractor_id_fk = :contractorId
		      AND c.dy_hod_user_id_fk IS NOT NULL
		      AND c.dy_hod_user_id_fk <> ''
		""", nativeQuery = true)
		List<Map<String, Object>> findContractsAndDyhodDesignationsByContractor(@Param("contractorId") String contractorId);

	@Query(value = """
		    SELECT DISTINCT
		        c.contract_id AS contractId,
		        us.designation AS designation
		    FROM contract c
		    LEFT JOIN [user] us ON c.dy_hod_user_id_fk = us.user_id
		    WHERE us.designation = :designation
		""", nativeQuery = true)
		List<Map<String, Object>> findContractsByDyhodDesignation(@Param("designation") String designation);

	@Query(value = """
		    SELECT c.contract_id
		    FROM contract c
		    INNER JOIN [user] u ON c.dy_hod_user_id_fk = u.user_id
		    WHERE u.user_name = :userName
		    """, nativeQuery = true)
		List<String> findContractIdsByDyHodUserName(@Param("userName") String userName);

	@Query("SELECT c.dyHodUserIdFk FROM Contract c WHERE c.contractId = :contractId")
	Optional<String> findDyHodUserIdByContractId(@Param("contractId") String contractId);

	@Query(value = """
		    SELECT DISTINCT 
		        c.contract_id AS contractId,
		        us.designation AS designation
		    FROM contract c
		    LEFT JOIN [user] us ON c.dy_hod_user_id_fk = us.user_id
		    WHERE us.designation IS NOT NULL
		""", nativeQuery = true)
		List<Map<String, Object>> findAllDyhodContracts();
	
	@Query(value = "SELECT LEFT(contractor_name, STRPOS(contractor_name || '-', '-') - 1) AS contractor_name " +
	        "FROM \"user\" u " +
	        "LEFT JOIN \"user\" u1 ON u1.user_id = u.reporting_to_id_srfk " +
	        "LEFT JOIN contractor c ON c.contractor_name = u1.user_name " +
	        "WHERE u.user_name = :userName", nativeQuery = true)
	Optional<String> findContractCompanyNameByCreatedUser(@Param("userName") String userName);
		
		@Query(value = """
							select distinct contract_id_fk from contract_executive where executive_user_id_fk = :userId;
				""", nativeQuery = true)
		Optional<List<String>> getAssignedContractsForEngineerAuth(@Param("userId") String UserId);
		
		
	

			@Query(value = """
			    SELECT DISTINCT
			        CAST(p.project_id AS VARCHAR) AS project_id,
			        p.project_name AS project_name
			    FROM project p
			    WHERE EXISTS (
			        SELECT 1
			        FROM contract c
			        WHERE c.project_id_fk = p.project_id
			          AND (
			              :isAdmin = TRUE
			              OR :viewOnly = TRUE
			              OR EXISTS (
			                  SELECT 1
			                  FROM contract_executive ce
			                  WHERE ce.contract_id_fk = c.contract_id
			                    AND ce.executive_user_id_fk = :userId
			              )
			          )
			          AND (
			              :category <> 'WORK'
			              OR EXISTS (
			                  SELECT 1
			                  FROM p6_activities a
			                  WHERE a.contract_id_fk = c.contract_id
			              )
			          )
			    )
			    ORDER BY p.project_name
			    """, nativeQuery = true)
			List<Object[]> findFilteredProjects(
			        @Param("userId") String userId,
			        @Param("category") String category,
			        @Param("isAdmin") boolean isAdmin,
			        @Param("viewOnly") boolean viewOnly
			);
			
			
			
			
			@Query(value = """
				    SELECT DISTINCT
				        CAST(c.contract_id AS VARCHAR) AS contract_id,
				        c.contract_short_name AS contract_name
				    FROM contract c
				    WHERE
				        c.project_id_fk = :projectId
				        AND (
				            :isAdmin = TRUE
				            OR :viewOnly = TRUE
				            OR EXISTS (
				                SELECT 1
				                FROM contract_executive ce
				                WHERE ce.contract_id_fk = c.contract_id
				                  AND ce.executive_user_id_fk = :userId
				            )
				        )
				        AND (
				            :category <> 'WORK'
				            OR EXISTS (
				                SELECT 1
				                FROM p6_activities a
				                WHERE a.contract_id_fk = c.contract_id
				            )
				        )
				    ORDER BY c.contract_short_name
				    """, nativeQuery = true)
				List<Object[]> findFilteredContracts(
				        @Param("userId") String userId,
				        @Param("category") String category,
				        @Param("isAdmin") boolean isAdmin,
				        @Param("viewOnly") boolean viewOnly,
				        @Param("projectId") String projectId
				);



}
