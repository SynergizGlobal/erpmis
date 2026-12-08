package com.er.erbackend.rfi.dto;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class BillItemSelectorDTO {

    private String id;

    private String name;

    private List<Item> items = new ArrayList<>();

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class Item {

        private String id;

        private String serialNo;

        private String description;

        private String code;

        private BigDecimal quantity;

        private String unit;
    }
}
