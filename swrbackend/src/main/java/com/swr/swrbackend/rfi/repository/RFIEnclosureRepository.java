package com.swr.swrbackend.rfi.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.swr.swrbackend.rfi.dto.EnclosureDTO;
import com.swr.swrbackend.rfi.dto.RfiEnclosureDTO;
import com.swr.swrbackend.rfi.entity.RFIEnclosure;

public interface RFIEnclosureRepository extends JpaRepository<RFIEnclosure, Long> {
	
	List<RFIEnclosure> findByRfiIdAndEnclosureName(Long rfiId, String enclosureName);
	
	@Query(value = """
		    SELECT
		        description_data.rfi_description AS rfiDescription,
		        enclosure_data.enclosures AS enclosureName,
		        re.enclosure_upload_file AS file
		    FROM rfi_enclosure re

		    LEFT JOIN LATERAL (
		        SELECT
		            STRING_AGG(
		                rd.rfi_description,
		                ', '
		                ORDER BY rd.id
		            ) AS rfi_description
		        FROM rfi_description rd
		        WHERE rd.id::text = ANY(
		            string_to_array(
		                replace(
		                    COALESCE(re.description, ''),
		                    ' ',
		                    ''
		                ),
		                ','
		            )
		        )
		    ) description_data
		        ON TRUE

		    LEFT JOIN LATERAL (
		        SELECT
		            STRING_AGG(
		                em.encloser_name,
		                ', '
		                ORDER BY em.id
		            ) AS enclosures
		        FROM rfi_enclosure_master em
		        WHERE em.id::text = ANY(
		            string_to_array(
		                replace(
		                    COALESCE(re.enclosure_name, ''),
		                    ' ',
		                    ''
		                ),
		                ','
		            )
		        )
		    ) enclosure_data
		        ON TRUE

		    WHERE re.rfi_id_fk = :rfiId
		    """, nativeQuery = true)
		List<EnclosureDTO> findEnclosuresByRfiId(
		        @Param("rfiId") Long rfiId
		);
	 
	 
	 List<RFIEnclosure> findAllByRfi_IdAndEnclosureName(Long rfiId, String enclosureName);

	 @Query("""
			 SELECT e
			 FROM RFIEnclosure e
			 WHERE e.rfi.id = :rfiId
			 """)
			 List<RFIEnclosure> findByRfiId(@Param("rfiId") Long rfiId);

	List<RFIEnclosure> findAllByRfi_IdAndEnclosureNameAndUploadedBy(Long rfiId, String enclosureName, String uploadedBy);

	Optional<RFIEnclosure> findByIdAndUploadedBy(Long id, String uploadedBy);

	@Query(value = "SELECT DISTINCT " +
	        "rem.id AS id, " +
	        "rem.encloser_name AS \"encloserName\", " +
	        "rem.rfi_category::text AS \"rfiCategory\" " +
	        "FROM rfi_description rd " +
	        "CROSS JOIN LATERAL " +
	        "  unnest(string_to_array(rd.enclosure_id_fks, ',')) AS x(enclosure_id) " +
	        "JOIN rfi_enclosure_master rem " +
	        "  ON rem.id = trim(x.enclosure_id)::int " +
	        "WHERE rem.rfi_category::text = :rfiCategory " +
	        "AND rd.rfi_category::text = :rfiCategory " +
	        "AND rd.rfi_description IN (:rfiDescription)",
	        nativeQuery = true)
	List<RfiEnclosureDTO> findEnclosureOptionsByCategory(
	        @Param("rfiCategory") String rfiCategory,
	        @Param("rfiDescription") List<String> rfiDescription);


}
