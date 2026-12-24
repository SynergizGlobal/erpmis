package com.er.erbackend.service;

import java.util.List;

import org.springframework.stereotype.Service;

import com.er.erbackend.DTO.UtilityShiftingDetailsDto;
import com.er.erbackend.repo.IUtilityShiftingDetailsRepository;

@Service
public class UtilityShiftingDetailsServiceImpl implements IUtilityShiftingDetailsService {

    private final IUtilityShiftingDetailsRepository repository;

    public UtilityShiftingDetailsServiceImpl(IUtilityShiftingDetailsRepository repository) {
        this.repository = repository;
    }

    @Override
    public List<UtilityShiftingDetailsDto> getDetails(String projectId) {
        return repository.findByProjectId(projectId.trim());
    }
}
