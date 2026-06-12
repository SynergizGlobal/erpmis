package com.swr.swrbackend.dms.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.swr.swrbackend.dms.common.CommonUtil;
import com.swr.swrbackend.dms.dto.DocumentFolderGridDTO;
import com.swr.swrbackend.dms.dto.FolderDTO;
import com.swr.swrbackend.dms.dto.FolderGridDTO;
import com.swr.swrbackend.dms.dto.SubFolderDTO;
import com.swr.swrbackend.dms.entity.SubFolder;
import com.swr.swrbackend.dms.repository.DocumentRepository;
import com.swr.swrbackend.dms.service.FolderService;
import com.swr.swrbackend.dms.service.SubFolderService;
import com.swr.swrbackend.entity.User;

import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/subfolders")
@RequiredArgsConstructor
public class SubFolderController {

    private final SubFolderService subFolderService;
    private final FolderService folderService;
    private final DocumentRepository documentRepository;

    @GetMapping("/{folderId}")
    public List<FolderDTO> getSubFolders(@PathVariable Long folderId){
        return folderService.getChildFolders(folderId);
    }

    @PostMapping("/create/{folderId}")
    public ResponseEntity<SubFolder> createSubFolder(
            @PathVariable("folderId") Long folderId,
            @RequestBody SubFolderDTO subFolderDTO) {
        SubFolder created = subFolderService.createSubFolder(folderId, subFolderDTO.getName());
        return ResponseEntity.ok(created);
    }
    
    @DeleteMapping("/{subFolderId}")
    public ResponseEntity<String> deleteSubFolder(@PathVariable("subFolderId") Long subFolderId) {
        subFolderService.deleteSubFolder(subFolderId);
        return ResponseEntity.ok("SubFolder deleted successfully");
    }

    // Existing grid endpoint for subfolders
    @PostMapping("/grid/{folderId}")
    public ResponseEntity<List<SubFolder>> getsubfolderGridByFolderId(
            @PathVariable("folderId") Long folderId,
            @RequestBody FolderGridDTO folderGridDto,
            HttpSession session) {
        User user = (User) session.getAttribute("user");
        if (CommonUtil.isITAdminOrSuperUser(user)) {
            return ResponseEntity.ok(subFolderService.getAllSubfolderGridByFolderId(
                    folderId, folderGridDto.getProjects(), folderGridDto.getContracts()));
        }
        return ResponseEntity.ok(subFolderService.getsubfolderGridByFolderId(
                folderId, user.getUserId(), folderGridDto.getProjects(), folderGridDto.getContracts()));
    }

    // NEW ENDPOINT: Get files directly inside a folder (not in subfolders)
    @PostMapping("/files/{folderId}")
    public ResponseEntity<List<DocumentFolderGridDTO>> getFilesDirectlyInFolder(
            @PathVariable("folderId") Long folderId,
            @RequestBody FolderGridDTO folderGridDto,
            HttpSession session) {
        
        User user = (User) session.getAttribute("user");
        List<String> projects = folderGridDto.getProjects();
        List<String> contracts = folderGridDto.getContracts();
        
        List<DocumentFolderGridDTO> files;
        
        if (CommonUtil.isITAdminOrSuperUser(user)) {
            files = documentRepository.getFilesDirectlyInFolder(folderId, projects, contracts);
        } else {
            files = documentRepository.getFilesDirectlyInFolderWithUser(folderId, user.getUserId(), projects, contracts);
        }
        
        return ResponseEntity.ok(files);
    }

    // Existing endpoint for files inside subfolder (keep as is)
    @PostMapping("/grid-files/{subFolderId}")
    public ResponseEntity<List<DocumentFolderGridDTO>> getFilesInSubFolder(
            @PathVariable("subFolderId") Long subFolderId,
            @RequestBody FolderGridDTO folderGridDto,
            HttpSession session) {
        
        User user = (User) session.getAttribute("user");
        List<String> projects = folderGridDto.getProjects();
        List<String> contracts = folderGridDto.getContracts();
        
        List<DocumentFolderGridDTO> files;
        
        if (CommonUtil.isITAdminOrSuperUser(user)) {
            files = documentRepository.getFilesForFolderGrid(String.valueOf(subFolderId), projects, contracts);
        } else {
            files = documentRepository.getFilesForFolderGrid(String.valueOf(subFolderId), user.getUserId(), projects, contracts);
        }
        
        return ResponseEntity.ok(files);
    }
}