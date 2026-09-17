package com.swr.swrbackend.DTO;

import lombok.Data;

@Data
public class CreateLabelRequest {

    private String name;

    private String color;
}