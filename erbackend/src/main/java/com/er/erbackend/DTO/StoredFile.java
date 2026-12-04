package com.er.erbackend.DTO;

import org.springframework.core.io.Resource;
import org.springframework.http.MediaType;
 
public record StoredFile(Resource resource, String fileName, MediaType mediaType) {
}
 