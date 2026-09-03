package com.swr.swrbackend.DTO;

import java.math.BigDecimal;
import java.time.LocalDate;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class MaterialReceipt {
    private String receipt_id;
    private String project_id;
    private String project_name;
    private Integer section_id;
    private String section_name;
    private String contract_id;
    private String contract_short_name;
    private String source_supplier;
    private String material_name;
    private BigDecimal quantity;
    private String unit;
    private String batch_lot_no;
    private String invoice_no;
    private LocalDate delivery_date;
    private String status;
    private String created_by;
    private String created_on;
    
    private String search;
    private Integer page;
    private Integer pageSize;
    @org.springframework.format.annotation.DateTimeFormat(pattern = "yyyy-MM-dd")
    private java.time.LocalDate delivery_date_from;

    @org.springframework.format.annotation.DateTimeFormat(pattern = "yyyy-MM-dd")
    private java.time.LocalDate delivery_date_to;

    // session/filter-only fields, not DB columns
    private String user_id;
    private String user_type_fk;
    private String user_role_code;

    // getters/setters for all fields
}