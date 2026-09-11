package com.swr.swrbackend.repo;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import com.swr.swrbackend.entity.DocumentRepository;

public interface DocumentRepositoryRepository
        extends JpaRepository<
                DocumentRepository,
                Long
        > {

                List<DocumentRepository> findByParentIdIsNullOrderByIsFolderDescDocumentNameAsc();

                List<DocumentRepository>findByParentIdOrderByIsFolderDescDocumentNameAsc(Long parentId);

                boolean existsByParentIdAndDocumentName(
                        Long parentId,
                        String documentName
                );

                 DocumentRepository findByParentIdAndDocumentName(Long parentId, String documentName);

                 DocumentRepository findByParentIdIsNullAndDocumentName(String documentName);

                 List<DocumentRepository> findByParentId(Long parentId);
}
