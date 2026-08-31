package com.swr.swrbackend.DTO;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.Setter;

@Data
@AllArgsConstructor
@Builder
@Setter
public class ReplyAttachmentDTO {
	
    private Long id;

    private String fileName;

    private String fileType;

    private String fileExtension;

    private Long fileSize;

    private String filePath;

    private String storageFileName;

}
