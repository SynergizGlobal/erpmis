package com.swr.swrbackend.dms.controller;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.swr.swrbackend.dms.common.CommonUtil;
import com.swr.swrbackend.dms.dto.FolderDTO;
import com.swr.swrbackend.dms.dto.FolderGridDTO;
import com.swr.swrbackend.dms.entity.Folder;
import com.swr.swrbackend.dms.service.FolderService;
import com.swr.swrbackend.dms.service.impl.FolderServiceImpl;
import com.swr.swrbackend.entity.User;

import jakarta.servlet.http.HttpSession;
import jakarta.transaction.Transactional;

@RestController
@RequestMapping("/api/folders")
public class FolderController {

    private final FolderService folderService;
    private final FolderServiceImpl folderServiceImpl;

    public FolderController(FolderService folderService, FolderServiceImpl folderServiceImpl) {
        this.folderService = folderService;
        this.folderServiceImpl = folderServiceImpl;
    }

    @PostMapping("/grid")
    public ResponseEntity<List<FolderDTO>> getAllFolders(@RequestBody FolderGridDTO folderGridDto, HttpSession session) {
        User user = (User) session.getAttribute("user");
        if (CommonUtil.isITAdminOrSuperUser(user)) {
            return ResponseEntity.ok(folderService.getAllFoldersByProjectsAndContracts(
                    folderGridDto.getProjects(), folderGridDto.getContracts()));
        }
        return ResponseEntity.ok(folderService.getAllFoldersByProjectsAndContracts(
                folderGridDto.getProjects(), folderGridDto.getContracts(), user.getUserId()));
    }

    @GetMapping("/get")
    public ResponseEntity<List<FolderDTO>> getAllFolders() {
        return ResponseEntity.ok(folderService.getAllFolders());
    }

    @GetMapping("/get/{id}")
    public ResponseEntity<FolderDTO> getFolderById(@PathVariable Long id) {
        return ResponseEntity.ok(folderService.getFolderById(id));
    }

    @PostMapping("/create")
    public ResponseEntity<FolderDTO> createFolder(@RequestBody FolderDTO folderDTO) {
        return ResponseEntity.ok(folderService.createFolder(folderDTO));
    }

    @PutMapping("/update-folder/{id}")
    public ResponseEntity<FolderDTO> updateFolder(@PathVariable Long id, @RequestBody FolderDTO folderDTO) {
        return ResponseEntity.ok(folderService.updateFolder(id, folderDTO));
    }

    @DeleteMapping("/delete-folder/{id}")
    public ResponseEntity<String> deleteFolder(@PathVariable Long id) {
        folderService.deleteFolder(id);
        return ResponseEntity.ok("Folder deleted successfully");
    }

    @DeleteMapping("/delete-subfolder/{id}")
    public ResponseEntity<String> deleteSubFolder(@PathVariable Long id) {
        folderService.deleteSubFolder(id);
        return ResponseEntity.ok("Subfolder deleted successfully");
    }

    @GetMapping("/get/name/{name}")
    public ResponseEntity<List<FolderDTO>> getFolderByName(@PathVariable("name") String name) {
        List<FolderDTO> list = new ArrayList<>();
        FolderDTO folderDto = folderService.getFolderByName(name);
        if (folderDto != null) list.add(folderDto);
        return ResponseEntity.ok(list);
    }

    @GetMapping("/tree")
    @Transactional
    public List<Folder> getFolderTree() {
        return folderService.getFolderTree();
    }

    @GetMapping("/search")
    public List<Folder> searchFolders(@RequestParam String q) {
        return folderService.searchFolders(q);
    }

    @GetMapping("/children/{parentId}")
    public ResponseEntity<List<FolderDTO>> getChildFolders(@PathVariable Long parentId) {
        return ResponseEntity.ok(folderService.getChildFolders(parentId));
    }
	
    @PostMapping("/migrate-subfolders")
    public ResponseEntity<Map<String, Object>> migrateSubFolders() {
        int migrated = folderServiceImpl.migrateSubFoldersToFolders();
        return ResponseEntity.ok(Map.of(
            "message", "Migration complete",
            "migrated", migrated
        ));
    }
}