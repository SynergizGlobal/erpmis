package com.er.erbackend.service;

import com.er.erbackend.config.BoqProperties;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;

@Component
public class LocalDiskBoqFileStore implements BoqFileStore {

    private final Path root;

    public LocalDiskBoqFileStore(BoqProperties props) {
        this.root = Path.of(props.getFileRoot()).toAbsolutePath().normalize();
        System.out.println(">>> BOQ FILE STORE ROOT: " + this.root);
    }

    @Override
    public byte[] load(String fileId) throws IOException {
        // 1. Try exact path
        Path p = root.resolve(fileId).normalize();
        if (Files.exists(p)) {
            System.out.println(">>> BOQ TRYING TO READ FILE (Exact): " + p);
            return Files.readAllBytes(p);
        }

        // 2. Try appending .pdf
        Path pPdf = root.resolve(fileId + ".pdf").normalize();
        if (Files.exists(pPdf)) {
            System.out.println(">>> BOQ TRYING TO READ FILE (+pdf): " + pPdf);
            return Files.readAllBytes(pPdf);
        }

        // 3. File truly not found
        System.out.println(">>> BOQ FAILED TO FIND FILE: " + p);
        throw new IOException("File not found in Storage: " + p);
    }
}