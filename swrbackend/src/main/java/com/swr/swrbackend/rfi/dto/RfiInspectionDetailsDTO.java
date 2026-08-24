package com.swr.swrbackend.rfi.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class RfiInspectionDetailsDTO {

    private RfiDTO rfi;

    private List<DescriptionEnclosureDTO> enclosures;

    private MeasurementDTO measurements;

    private List<RfiAttachmentDTO> attachments;
}