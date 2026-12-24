package com.er.erbackend.repo;

import java.util.List;

import com.er.erbackend.DTO.UtilityShiftingDetailsDto;

public interface IUtilityShiftingDetailsRepository {

    List<UtilityShiftingDetailsDto> findByProjectId(String projectId);
}
