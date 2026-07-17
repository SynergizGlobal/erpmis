package com.swr.swrbackend.rfi.dto;


import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class EnclosureDTO {
	private String rfiDescription;
    private String enclosureName;
    private String file;
}

