package com.swr.swrbackend.DTO;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.util.List;
import java.util.Map;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class FilterOptionsResponse {
 private List<Map<String, Object>> projects; 
 private List<Map<String, Object>> sections;
 private List<Map<String, Object>> contracts;
 private List<Map<String, Object>> materials;
}