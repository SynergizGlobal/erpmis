package com.er.erbackend.rfi.service;

import java.util.List;
import java.util.Optional;

import com.er.erbackend.rfi.constants.RfiCategory;
import com.er.erbackend.rfi.dto.EnclosureListDto;
import com.er.erbackend.rfi.dto.EnclosureNameDto;
import com.er.erbackend.rfi.dto.RfiEnclosureDTO;
import com.er.erbackend.rfi.entity.RfiEnclosureMaster;

public interface EncloserMasterService {
	
	List<RfiEnclosureDTO>  getDistinctEncloserNamesByAction(String action);

	 public List<EnclosureNameDto> getEnclosureNamesByCategory(RfiCategory rfiCategory);
	 
	    List<EnclosureNameDto> getEnclosureNamesByAction();
	 
	    Optional<RfiEnclosureMaster> findById(Long id);
	    
	    RfiEnclosureMaster saveEnclosure(RfiEnclosureMaster enclosure);

	  //  Enclosure updateEnclosure(Long id, Enclosure updatedData);

	    void deleteById(Long id);

	    public List<EnclosureListDto> getAllEnclosures();
		boolean existsByNameAndAction(String encloserName, String action);

}
