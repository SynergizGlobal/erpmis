package com.er.erbackend.service;

import java.util.List;

import com.er.erbackend.DTO.UtilityShiftingDetailsDto;

public interface IUtilityShiftingDetailsService {

    List<UtilityShiftingDetailsDto> getDetails(String projectId);
}
