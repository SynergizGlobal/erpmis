package com.swr.swrbackend.rfi.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.swr.swrbackend.rfi.dto.DescriptionEnclosureDTO;
import com.swr.swrbackend.rfi.entity.RfiDescription;

@Repository
public interface RfiDescriptionRepository extends  JpaRepository<RfiDescription, Integer>{
	
	@Query("SELECT r FROM RfiDescription r WHERE r.activity IN :activities")
	List<RfiDescription> findByActivity(@Param("activities") List<String> activities);
	
	@Query(value = """
		    SELECT *
		    FROM rfi_description
		    WHERE activity IN (:activities)
		      AND rfi_category = CAST(:rfiCategory AS rfi_category_enum)
		    """, nativeQuery = true)
		List<RfiDescription> findByActivityAndRfiType(
		        @Param("activities") List<String> activities,
		        @Param("rfiCategory") String rfiType
		);


		@Query(value = """
		    SELECT *
		    FROM rfi_description
		    WHERE material_id_fk = :materialId
		      AND rfi_category = CAST(:rfiCategory AS rfi_category_enum)
		    """, nativeQuery = true)
		List<RfiDescription> findByMaterialIdAndRfiType(
		        @Param("materialId") Long materialId,
		        @Param("rfiCategory") String rfiType
		);
	
	@Query(value = """
	        SELECT
	            rd.id AS id,
	            rd.activity AS activity,
	            rd.material_id_fk AS  material,
	            rd.rfi_description AS rfiDescription,
	            rd.enclosure_id_fks AS enclosureIds,

	            STRING_AGG(
	                em.encloser_name,
	                ', ' ORDER BY em.id
	            ) AS enclosures,

	            rd.rfi_category::text AS rfiCategory,

	            CASE
	                WHEN EXISTS (
	                    SELECT 1
	                    FROM rfi_data r
	                    WHERE r.rfi_description IS NOT NULL
	                      AND rd.id::text = ANY(
	                          STRING_TO_ARRAY(r.rfi_description, ',')
	                      )
	                )
	                THEN false
	                ELSE true
	            END AS canDelete

	        FROM rfi_description rd

	        LEFT JOIN rfi_enclosure_master em
	            ON em.id = ANY(
	                STRING_TO_ARRAY(
	                    rd.enclosure_id_fks,
	                    ','
	                )::bigint[]
	            )

	        GROUP BY
	            rd.id,
	            rd.activity,
	            rd.rfi_description,
	            rd.enclosure_id_fks,
	            rd.rfi_category

	        ORDER BY rd.id
	        """, nativeQuery = true)
	List<Object[]> findReferenceFormData();


        
        
        @Query(value = """
        	    SELECT *
        	    FROM rfi_description
        	    WHERE rfi_category::text = :rfiCategory
        	    """, nativeQuery = true)
        	List<RfiDescription> findByRfiCategory(
        	        @Param("rfiCategory") String rfiCategory
        	);


        	@Query(value = """
        	    SELECT *
        	    FROM rfi_description
        	    WHERE rfi_category::text = :rfiCategory
        	      AND material_id_fk = :materialId
        	    """, nativeQuery = true)
        	List<RfiDescription> findByRfiCategoryAndMaterialId(
        	        @Param("rfiCategory") String rfiCategory,
        	        @Param("materialId") Long materialId
        	);
        
        
        @Query(value = """
 SELECT
    r.id AS "rfiId",
    rd.id AS "rfiDescriptionId",
    rd.rfi_description AS "rfiDescription",
    em.id AS "enclosureId",
    em.encloser_name AS "encloserName",
    em.action AS action,
    re.id AS "enclosureUploadedFileId",
    re.enclosure_upload_file AS "enclosureUploadedFile"
 
FROM rfi_data r
 
JOIN LATERAL
    unnest(
        string_to_array(
            REPLACE(COALESCE(r.rfi_description, ''), ' ', ''),
            ','
        )
    ) AS desc_id
    ON TRUE
 
JOIN rfi_description rd
    ON rd.id = TRIM(desc_id)::INTEGER
 
JOIN LATERAL
    unnest(
        string_to_array(
            REPLACE(COALESCE(r.enclosures, ''), ' ', ''),
            ','
        )
    ) AS enc_id
    ON TRUE
 
JOIN rfi_enclosure_master em
    ON em.id = TRIM(enc_id)::INTEGER
 
LEFT JOIN rfi_enclosure re
    ON re.rfi_id_fk = r.id
    AND TRIM(re.description) ~ '^[0-9]+$'
    AND TRIM(re.description)::INTEGER = rd.id
    AND TRIM(re.enclosure_name) ~ '^[0-9]+$'
    AND TRIM(re.enclosure_name)::INTEGER = em.id
 
WHERE r.id = :rfiId
 
ORDER BY rd.id, em.id;
                """, nativeQuery = true)
        List<DescriptionEnclosureDTO> findDescriptionEnclosures(@Param("rfiId") Long rfiId);

}
