package com.swr.swrbackend.rfi.serviceImpl;

import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Service;

import com.swr.swrbackend.rfi.constants.RfiCategory;
import com.swr.swrbackend.rfi.dto.EnclosureListDto;
import com.swr.swrbackend.rfi.dto.EnclosureNameDto;
import com.swr.swrbackend.rfi.dto.RfiEnclosureDTO;
import com.swr.swrbackend.rfi.entity.RfiEnclosureMaster;
import com.swr.swrbackend.rfi.repository.EncloserMasterRepository;
import com.swr.swrbackend.rfi.service.EncloserMasterService;

import lombok.RequiredArgsConstructor;


@Service
@RequiredArgsConstructor
public class EncloserMasterServiceImpl implements EncloserMasterService {

	 private final EncloserMasterRepository repository;
	 
	 @Override
	    public List<RfiEnclosureDTO> getDistinctEncloserNamesByAction(String action) {
	        return repository.findAllEncloserNameByAction(action);
	    }
	 
	 
	 @Override
	 public List<EnclosureNameDto> getEnclosureNamesByAction() {
	     return repository.findEnclosureNames();
	 }

	 @Override
	 public List<EnclosureNameDto> getEnclosureNamesByCategory(
	         RfiCategory rfiCategory) {

	     return repository.findEnclosureNamesByCategory(rfiCategory);
	 }
	    
	    @Override
	    public Optional<RfiEnclosureMaster> findById(Long id) {
	        return repository.findById(id);
	    }
	    
	    @Override
	    public RfiEnclosureMaster saveEnclosure(RfiEnclosureMaster enclosure) {
	        return repository.save(enclosure);
	    }
	    
	    @Override
	    public boolean existsByNameAndAction(String name, String action) {
	        return repository.existsByEncloserNameIgnoreCaseAndActionIgnoreCase(name, action);
	    }

	    @Override
	    public List<EnclosureListDto> getAllEnclosures() {
	        return repository.findAllEnclosuresWithUsage();
	    }

	    
	    @Override
	    public void deleteById(Long id) {
	        repository.deleteById(id);
	    }

}
