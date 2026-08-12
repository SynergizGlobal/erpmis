package com.swr.swrbackend.rfi.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.swr.swrbackend.rfi.entity.RfiDescription;

@Repository
public interface RfiDescriptionRepository extends  JpaRepository<RfiDescription, Integer>{
	
	@Query("SELECT r FROM RfiDescription r WHERE r.activity IN :activities")
	List<RfiDescription> findByActivity(@Param("activities") List<String> activities);
	
	
	
    @Query(value = """
            SELECT
                rd.id AS id,
                rd.activity AS activity,
                rd.rfi_description AS rfiDescription,
                rd.enclosure_id_fks AS enclosureIds,
                STRING_AGG(
                    em.encloser_name,
                    ', ' ORDER BY em.id
                ) AS enclosures,
                rd.rfi_category::text AS rfiCategory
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

}
