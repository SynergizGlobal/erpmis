package com.swr.swrbackend.rfi.dto;

import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class EnclosureFileDto {
	private Long id;
	private String description;
    private String enclosureName;
    private List<String> files;
}
