package com.er.erbackend.repo;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import com.er.erbackend.entity.DocumentRepository;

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

                 List<DocumentRepository>
                        findByOwnerUserIdAndParentIdIsNullOrderByIsFolderDescDocumentNameAsc(
                        String ownerUserId
                        );

                        List<DocumentRepository>
                        findByOwnerUserIdAndParentIdOrderByIsFolderDescDocumentNameAsc(
                        String ownerUserId,
                        Long parentId
                        );

                        Optional<DocumentRepository> findByIdAndOwnerUserId(
                        Long id,
                        String ownerUserId
                        );

                        boolean existsByOwnerUserIdAndParentIdAndDocumentName(
                        String ownerUserId,
                        Long parentId,
                        String documentName
                        );

                        boolean existsByOwnerUserIdAndParentIdIsNullAndDocumentName(
                        String ownerUserId,
                        String documentName
                        );

                 @Query("""
                        SELECT d
                        FROM DocumentRepository d
                        WHERE d.parentId IS NULL
                        AND d.category = 'Repository'
                        AND (d.filePath IS NULL OR
                                (d.filePath NOT LIKE '%/incoming/%'
                                AND d.filePath NOT LIKE '%/outgoing/%'))
                        ORDER BY d.isFolder DESC, d.documentName ASC
                        """)
                        List<DocumentRepository> findVisibleRootItems();
}
