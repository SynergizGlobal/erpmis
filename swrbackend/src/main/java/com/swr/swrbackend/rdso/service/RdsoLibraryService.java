package com.swr.swrbackend.rdso.service;

import java.util.List;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.swr.swrbackend.rdso.dto.*;
import com.swr.swrbackend.rdso.entity.*;
import com.swr.swrbackend.rdso.repository.*;

@Service
@Transactional(readOnly = true)
public class RdsoLibraryService {
    private final RdsoCategoryRepository categories;
    private final RdsoSubheadRepository subheads;
    private final RdsoDrawingRepository drawings;
    private final RdsoFileRepository files;

    public RdsoLibraryService(RdsoCategoryRepository categories, RdsoSubheadRepository subheads,
                              RdsoDrawingRepository drawings, RdsoFileRepository files) {
        this.categories = categories; this.subheads = subheads;
        this.drawings = drawings; this.files = files;
    }

    public List<RdsoCategoryDto> listCategories() {
        return categories.findAll(org.springframework.data.domain.Sort.by("name")).stream()
                .map(c -> new RdsoCategoryDto(c.getId(), c.getName(), c.getSourceUrl())).collect(Collectors.toList());
    }
    public List<RdsoSubheadDto> listSubheads(Long categoryId) {
        return subheads.findByCategoryIdOrderByName(categoryId).stream()
                .map(s -> new RdsoSubheadDto(s.getId(), categoryId, s.getName(), s.getSourceUrl())).collect(Collectors.toList());
    }
    public List<RdsoDrawingDto> listDrawings(Long subheadId) {
        return drawings.findBySubheadIdOrderByName(subheadId).stream()
                .map(d -> new RdsoDrawingDto(d.getId(), subheadId, d.getDrawingKey(), d.getName(), d.getDescription(), d.getSourceUrl())).collect(Collectors.toList());
    }
    public List<RdsoFileDto> listCurrentFiles(Long drawingId) {
        return files.findByDrawingIdAndCurrentTrueOrderByOriginalFileName(drawingId).stream()
                .map(f -> new RdsoFileDto(f.getId(), drawingId, f.getOriginalFileName(), f.getContentType(), f.getFileSize(), f.isCurrent())).collect(Collectors.toList());
    }
    public RdsoFile getFile(Long id) {
        return files.findById(id).orElseThrow(() -> new jakarta.persistence.EntityNotFoundException("RDSO file not found"));
    }
}
