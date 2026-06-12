package com.swr.swrbackend.DTO;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class LandAcquisitionRequestDTO {

    private int draw;
    private int start;
    private int length;

    private String project_id;
    private String la_file_type;
    private String searchValue;

}
