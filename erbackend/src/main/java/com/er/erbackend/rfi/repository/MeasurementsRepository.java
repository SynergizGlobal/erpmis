package com.er.erbackend.rfi.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.er.erbackend.rfi.dto.MeasurementDTO;
import com.er.erbackend.rfi.entity.Measurements;

public interface MeasurementsRepository extends JpaRepository<Measurements, Long> {

	List<Measurements> findByRfiId(Long id);
	
	
	@Query(value = """
	        SELECT
	            m.measurement_type AS "measurementType",
	            m.length AS "L",
	            m.breadth AS "B",
	            m.height AS "H",
	            m.weight AS "weight",
	            m.units AS "units",
	            m.no_of_items AS "No",
	            m.total_qty AS "totalQty",
	            m.activity_id_fk AS "activityIdFk",
	            m.activity_name AS "activityName",
	            COALESCE(NULLIF(TRIM(m.component), ''), p.component) AS "component",
	            COALESCE(NULLIF(TRIM(m.element), ''), p.element) AS "element",
	            m.description AS "description",
	            m.bill_item AS "billItem"
	        FROM measurements m
	        LEFT JOIN LATERAL (
	            SELECT
	                a.component AS component,
	                a.component_id AS element
	            FROM p6_activities a
	            WHERE a.p6_activity_id = m.activity_id_fk
	            LIMIT 1
	        ) p ON TRUE
	        WHERE m.rfi_id_fk = :rfiId
	        ORDER BY m.id
	        """, nativeQuery = true)
	List<MeasurementDTO> findMeasurementByRfiId(@Param("rfiId") Long rfiId);
	
	
	/*@Query(value = """
	        SELECT
	            measurement_type AS "measurementType",
	            length AS "L",
	            breadth AS "B",
	            height AS "H",
	            weight AS "weight",
	            units AS "units",
	            no_of_items AS "No",
	            total_qty AS "totalQty",
	            activity_id_fk AS "activityIdFk",
	            activity_name AS "activityName",
	            component AS "component",
	            element AS "element",
	            description as "description" 
	        FROM measurements
	        WHERE rfi_id_fk = :rfiId
	        ORDER BY id
	        """, nativeQuery = true)
	List<MeasurementDTO> findMeasurement(
	        @Param("rfiId") Long rfiId
	);*/
	

@Query(value = """
    SELECT
        m.id AS "id",
        m.measurement_type AS "measurementType",
        m.length           AS "L",
        m.breadth          AS "B",
        m.height           AS "H",
        m.weight           AS "weight",
        m.units            AS "units",
        m.no_of_items      AS "No",
        m.total_qty        AS "totalQty",
        m.activity_id_fk   AS "activityIdFk",
        m.activity_name    AS "activityName",
        COALESCE(
            NULLIF(TRIM(m.component), ''),
            p.component
        ) AS "component",
        COALESCE(
            NULLIF(TRIM(m.element), ''),
            p.element
        ) AS "element",
        m.description AS "description",
        m.bill_item AS "billItem"

    FROM measurements m

    LEFT JOIN LATERAL (
        SELECT
            a.component AS component,
            a.component_id AS element
        FROM p6_activities a
        WHERE a.p6_activity_id = m.activity_id_fk
        LIMIT 1
    ) p ON TRUE

    WHERE m.rfi_id_fk = :rfiId

    ORDER BY m.id
    """, nativeQuery = true)
List<MeasurementDTO> findMeasurement(@Param("rfiId") Long rfiId);

	
    @Query(value = """
            SELECT
                measurement_type AS "measurementType",
                length AS "L",
                breadth AS "B",
                height AS "H",
                weight AS "weight",
                units AS "units",
                no_of_items AS "No",
                total_qty AS "totalQty"
            FROM measurements
            WHERE rfi_id_fk = :rfiId
            ORDER BY id
            """, nativeQuery = true)
        List<MeasurementDTO> findMeasurements(
                @Param("rfiId") Long rfiId
        );
	
    @Modifying
    @Query("DELETE FROM Measurements m WHERE m.rfi.id = :rfiId")
    void deleteByRfiId(@Param("rfiId") Long rfiId);
}
