package com.swr.swrbackend.dms.service.impl;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.swr.swrbackend.dms.dto.FolderDTO;
import com.swr.swrbackend.dms.dto.SubFolderDTO;
import com.swr.swrbackend.dms.entity.Folder;
import com.swr.swrbackend.dms.entity.SubFolder;
import com.swr.swrbackend.dms.repository.FolderRepository;
import com.swr.swrbackend.dms.repository.SubFolderRepository;
import com.swr.swrbackend.dms.service.FolderService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class FolderServiceImpl implements FolderService {

    private final FolderRepository folderRepository;
    private final SubFolderRepository subFolderRepository;

    /**
     * Returns ALL folders (root + nested at every depth).
     * SubFolders stored in sub_folders table are NOT returned here —
     * they are returned inside each FolderDTO's subFolders[] list.
     * The frontend flattens them into the tree using parentId.
     */
    @Override
    @Transactional(readOnly = true)
    public List<FolderDTO> getAllFolders() {
        return folderRepository.findAll()
                .stream()
                .map(this::toDTOWithSubFolders)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public FolderDTO getFolderById(Long id) {
        Folder folder = folderRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Folder not found"));
        return toDTOWithSubFolders(folder);
    }

    @Override
    @Transactional(readOnly = true)
    public FolderDTO getFolderByName(String name) {
        return folderRepository.findByNameWithSubFolders(name)
                .map(this::toDTOWithSubFolders)
                .orElse(null);
    }

    // ── WRITE ─────────────────────────────────────────────────────────────────

    @Override
    @Transactional
    public FolderDTO createFolder(FolderDTO folderDTO) {
        // Validate: if parentId is provided, it must exist in the folders table
        Long parentId = folderDTO.getParentId();
        if (parentId != null) {
            boolean parentExists = folderRepository.existsById(parentId);
            if (!parentExists) {
                throw new RuntimeException(
                    "Parent folder not found with id: " + parentId +
                    ". This ID may belong to a sub_folders row, not a folders row. " +
                    "Please migrate sub-folders first via POST /api/folders/migrate-subfolders."
                );
            }
        }

        Folder folder = new Folder();
        folder.setName(folderDTO.getName());
        folder.setParentId(parentId);
        Folder saved = folderRepository.save(folder);
        return toDTO(saved);
    }

    @Override
    @Transactional
    public FolderDTO updateFolder(Long id, FolderDTO folderDTO) {
        Folder folder = folderRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Folder not found"));

        folder.setName(folderDTO.getName());

        if (folderDTO.getSubFolders() != null) {
            Map<Long, SubFolder> existing =
                    folder.getSubFolders().stream()
                            .collect(Collectors.toMap(SubFolder::getId, sf -> sf));

            for (SubFolderDTO sfDto : folderDTO.getSubFolders()) {
                if (sfDto.getId() != null && existing.containsKey(sfDto.getId())) {
                    existing.get(sfDto.getId()).setName(sfDto.getName());
                    existing.remove(sfDto.getId());
                } else {
                    folder.getSubFolders().add(new SubFolder(sfDto.getName(), folder));
                }
            }
        }

        return toDTOWithSubFolders(folderRepository.save(folder));
    }

    @Override
    @Transactional
    public void deleteFolder(Long folderId) {
        folderRepository.deleteById(folderId);
    }

    @Override
    @Transactional
    public void deleteSubFolder(Long subFolderId) {
        subFolderRepository.deleteById(subFolderId);
    }

    /**
     * ONE-TIME MIGRATION: Copies every row from sub_folders into the folders table
     * as a proper child Folder (parentId = the parent folder's ID).
     * After migration the sub_folders table can be left in place (it won't be used
     * for new nesting) or dropped — your choice.
     *
     * Safe to call multiple times — skips sub-folders that were already migrated
     * (detected by name+parentId already existing in folders).
     *
     * Returns the number of sub-folders that were migrated.
     */
    @Transactional
    public int migrateSubFoldersToFolders() {
        List<SubFolder> all = subFolderRepository.findAll();
        int count = 0;
        for (SubFolder sf : all) {
            if (sf.getFolder() == null) continue;
            Long parentId = sf.getFolder().getId();
            String name   = sf.getName();
            // Skip if already migrated
            boolean alreadyExists = folderRepository
                    .findByNameAndParentId(name, parentId)
                    .isPresent();
            if (alreadyExists) {
                log.info("Skipping already-migrated sub-folder '{}' under folder {}", name, parentId);
                continue;
            }
            Folder newFolder = new Folder(name, parentId);
            folderRepository.save(newFolder);
            log.info("Migrated sub-folder '{}' (id={}) → new Folder under parentId={}", name, sf.getId(), parentId);
            count++;
        }
        return count;
    }

    // ── QUERY ─────────────────────────────────────────────────────────────────

    @Override
    @Transactional(readOnly = true)
    public List<FolderDTO> getAllFoldersByProjectsAndContracts(
            List<String> project, List<String> contract, String userId) {
        return folderRepository
                .getAllFoldersByProjectsAndContracts(project, contract, userId)
                .stream()
                .map(this::toDTO)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<FolderDTO> getAllFoldersByProjectsAndContracts(
            List<String> projects, List<String> contracts) {
        return folderRepository
                .getAllFoldersByProjectsAndContractsWithSubFolders(projects, contracts)
                .stream()
                .map(this::toDTOWithSubFolders)
                .toList();
    }

    @Override
    public List<Folder> getFolderTree() {
        return folderRepository.findByParentIdIsNull();
    }

    @Override
    @Transactional
    public void saveFolder(Folder folder) {
        folderRepository.save(folder);
    }

    @Override
    public List<Folder> searchFolders(String name) {
        return folderRepository.findByNameContainingIgnoreCase(name);
    }

    @Override
    public List<FolderDTO> getChildFolders(Long parentId) {
        return folderRepository.findByParentId(parentId)
                .stream()
                .map(this::toDTO)
                .toList();
    }

    // ── MAPPERS ───────────────────────────────────────────────────────────────

    private FolderDTO toDTO(Folder folder) {
        FolderDTO dto = new FolderDTO(folder.getId(), folder.getName());
        dto.setParentId(folder.getParentId());
        return dto;
    }

    private FolderDTO toDTOWithSubFolders(Folder folder) {
        List<SubFolderDTO> subFolders = folder.getSubFolders() == null
                ? List.of()
                : folder.getSubFolders().stream()
                        .map(sf -> new SubFolderDTO(sf.getId(), sf.getName()))
                        .toList();

        FolderDTO dto = new FolderDTO(folder.getId(), folder.getName(), subFolders);
        dto.setParentId(folder.getParentId());
        return dto;
    }
}