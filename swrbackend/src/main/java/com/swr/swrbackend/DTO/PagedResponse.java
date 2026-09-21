package com.swr.swrbackend.DTO;


import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.util.List;
import lombok.*;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PagedResponse<T> {
 private List<T> data;
 private long totalRecords;
 private int totalPages;
 private int currentPage;
 private int pageSize;
}