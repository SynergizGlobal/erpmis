package com.swr.swrbackend.DTO;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class SpanRow {
    private String span;       // A1-P1, P1-P2...
    private String type;       // span type / bridge type used for this span
    private String girders;
}