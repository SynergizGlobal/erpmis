package com.swr.swrbackend.dms.service.impl;
import java.util.List;

import java.util.stream.Collectors;

import org.springframework.stereotype.Service;

import com.swr.swrbackend.dms.dto.StatusDTO;
import com.swr.swrbackend.dms.entity.Status;
import com.swr.swrbackend.dms.repository.StatusRepository;
import com.swr.swrbackend.dms.service.StatusService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class StatusServiceImpl implements StatusService{

	
	 private final StatusRepository statusRepository;


		@Override
		public List<StatusDTO> getAllStatuses() {
	        return statusRepository.findAll().stream()
	                .map(status -> new StatusDTO(status.getId(), status.getName()))
	                .collect(Collectors.toList());
	    }
		@Override
		public StatusDTO getStatusById(Long id)  {
	        Status status = statusRepository.findById(id)
	                .orElseThrow(() -> new RuntimeException("Status not found"));
	        return new StatusDTO(status.getId(), status.getName());
	    }

		@Override
		public StatusDTO createStatus(StatusDTO statusDTO) {
	        if (statusRepository.existsByName(statusDTO.getName())) {
	            throw new RuntimeException("Status already exists");
	        }
	        Status status = new Status(statusDTO.getName());
	        Status savedStatus = statusRepository.save(status);
	        return new StatusDTO(savedStatus.getId(), savedStatus.getName());
	    }
		@Override
		public StatusDTO updateStatus(Long id, StatusDTO statusDTO) {
	        Status status = statusRepository.findById(id)
	                .orElseThrow(() -> new RuntimeException("Status not found"));
	        status.setName(statusDTO.getName());
	        Status updatedStatus = statusRepository.save(status);
	        return new StatusDTO(updatedStatus.getId(), updatedStatus.getName());
	    }

		@Override
		public void deleteStatus(Long id) {
	        statusRepository.deleteById(id);
	    }
	  

}
