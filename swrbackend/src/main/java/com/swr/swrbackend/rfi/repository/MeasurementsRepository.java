package com.swr.swrbackend.rfi.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.swr.swrbackend.rfi.dto.MeasurementDTO;
import com.swr.swrbackend.rfi.entity.Measurements;

public interface MeasurementsRepository extends JpaRepository<Measurements, Long> {

	Optional<Measurements> findByRfiId(Long id);

	@Query(value = "SELECT measurement_type AS \"measurementType\", " +
	        "length AS \"L\", breadth AS \"B\", height AS \"H\", " +
	        "weight, units, no_of_items AS \"No\", total_qty AS \"totalQty\" " +
	        "FROM measurements WHERE rfi_id_fk = :rfiId", nativeQuery = true)
	Optional<MeasurementDTO> findMeasurementByRfiId(@Param("rfiId") Long rfiId);
	
	
	@Query(value = """
		    SELECT
		        measurement_type AS "measurementType",
		        length AS "L",
		        breadth AS "B",
		        height AS "H",
		        weight AS weight,
		        units AS units,
		        no_of_items AS "No",
		        total_qty AS "totalQty"

		    FROM measurements

		    WHERE rfi_id_fk = :rfiId

		    """, nativeQuery = true)
		MeasurementDTO findMeasurement(
		        @Param("rfiId") Long rfiId
		);
	
	
	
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
	
	
}
