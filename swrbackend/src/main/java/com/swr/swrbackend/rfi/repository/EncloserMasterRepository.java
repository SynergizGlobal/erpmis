package com.swr.swrbackend.rfi.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.swr.swrbackend.rfi.constants.RfiCategory;
import com.swr.swrbackend.rfi.dto.EnclosureNameDto;
import com.swr.swrbackend.rfi.dto.RfiEnclosureDTO;
import com.swr.swrbackend.rfi.entity.RfiEnclosureMaster;

public interface EncloserMasterRepository extends JpaRepository<RfiEnclosureMaster, Long> {
	@Query("SELECT new com.swr.swrbackend.rfi.dto.RfiEnclosureDTO(e.id, e.encloserName) " +
	           "FROM RfiEnclosureMaster e WHERE e.action = :action")
	    List<RfiEnclosureDTO> findAllEncloserNameByAction(@Param("action") String action);
	
	
	@Query("""
		    SELECT DISTINCT new com.swr.swrbackend.rfi.dto.EnclosureNameDto(
		        e.id,
		        e.encloserName,
		        e.action,
		        e.rfiCategory
		    )
		    FROM RfiEnclosureMaster e
		    ORDER BY e.encloserName
		""")
		List<EnclosureNameDto> findEnclosureNames();

		
	@Query("""
		    SELECT DISTINCT new com.swr.swrbackend.rfi.dto.EnclosureNameDto(
		        e.id,
		        e.encloserName,
		        e.action,
		        e.rfiCategory
		    )
		    FROM RfiEnclosureMaster e
		    WHERE e.rfiCategory = :rfiCategory
		    ORDER BY e.encloserName
		""")
		List<EnclosureNameDto> findEnclosureNamesByCategory(
		        @Param("rfiCategory") RfiCategory rfiCategory
		);
	
	boolean existsByEncloserNameIgnoreCaseAndActionIgnoreCase(String name, String action);
}
