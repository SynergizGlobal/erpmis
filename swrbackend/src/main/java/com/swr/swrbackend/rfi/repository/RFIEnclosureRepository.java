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
	
	 @Query(value = "SELECT " +
	            "description as rfiDescription, " +
	            "enclosure_name AS enclosureName, " +
	            "enclosure_upload_file AS file " +
	            "FROM rfi_enclosure " +
	            "WHERE rfi_id_fk = :rfiId",
	            nativeQuery = true)
	    List<EnclosureDTO> findEnclosuresByRfiId(@Param("rfiId") Long rfiId);
	 
	 
	 List<RFIEnclosure> findAllByRfi_IdAndEnclosureName(Long rfiId, String enclosureName);

	 @Query("""
			 SELECT e
			 FROM RFIEnclosure e
			 WHERE e.rfi.id = :rfiId
			 """)
			 List<RFIEnclosure> findByRfiId(@Param("rfiId") Long rfiId);

	List<RFIEnclosure> findAllByRfi_IdAndEnclosureNameAndUploadedBy(Long rfiId, String enclosureName, String uploadedBy);

	Optional<RFIEnclosure> findByIdAndUploadedBy(Long id, String uploadedBy);

	@Query(value = "SELECT " +
	        "id AS id, " +
	        "encloser_name AS encloserName, " +
	        "check_list_title AS checkListTitle, " +
	        "rfi_category::text AS rfiCategory " +
	        "FROM rfi_enclosure_master " +
	        "WHERE rfi_category::text = :rfiCategory",
	        nativeQuery = true)
	List<RfiEnclosureDTO> findEnclosureOptionsByCategory(@Param("rfiCategory") String rfiCategory);


}
