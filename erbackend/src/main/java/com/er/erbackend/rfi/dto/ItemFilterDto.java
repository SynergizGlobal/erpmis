package com.er.erbackend.rfi.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class ItemFilterDto {

    private Long itemId;

    private String itemName;
}