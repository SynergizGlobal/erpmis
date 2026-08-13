package com.swr.swrbackend.rdso.service;

import java.nio.file.Path;
import java.nio.file.Paths;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import com.swr.swrbackend.rdso.entity.RdsoFile;

@Service
public class RdsoStorageService {
    private final Path root;

    public RdsoStorageService(@Value("${rdso.crawler.storage-root:${file.upload-dir}/rdso}") String storageRoot) {
        this.root = Paths.get(storageRoot).toAbsolutePath().normalize();
    }

    public ResponseEntity<Resource> open(RdsoFile file, boolean download) {
        try {
            Path requested = root.resolve(file.getStoredRelativePath()).normalize();
            if (!requested.startsWith(root)) {
                throw new IllegalArgumentException("Invalid storage path");
            }
            Resource resource = new UrlResource(requested.toUri());
            if (!resource.exists() || !resource.isReadable()) {
                return ResponseEntity.notFound().build();
            }
            MediaType type = MediaType.APPLICATION_OCTET_STREAM;
            if (file.getContentType() != null) {
                try { type = MediaType.parseMediaType(file.getContentType()); } catch (Exception ignored) { }
            }
            String disposition = (download ? "attachment" : "inline") + "; filename=\"" +
                    file.getOriginalFileName().replaceAll("[\\\"\\r\\n]", "_") + "\"";
            return ResponseEntity.ok().contentType(type)
                    .header(HttpHeaders.CONTENT_DISPOSITION, disposition).body(resource);
        } catch (java.io.IOException e) {
            throw new IllegalStateException("Unable to read RDSO file", e);
        }
    }
}
