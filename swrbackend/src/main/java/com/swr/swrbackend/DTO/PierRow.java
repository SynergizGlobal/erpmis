package com.swr.swrbackend.DTO;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class PierRow {
    private String name;        // Abutment 1, Pier 1...
    private String foundation;  // Open Foundation / Pile Foundation
    private String piles;
    private String lifts;
}