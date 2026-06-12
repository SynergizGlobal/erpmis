package com.swr.swrbackend.dms.service;

import java.util.List;

import com.swr.swrbackend.dms.dto.FolderDTO;
import com.swr.swrbackend.dms.entity.Folder;



public interface FolderService {


    public List<FolderDTO> getAllFolders();

    public FolderDTO getFolderById(Long id); 

    public FolderDTO createFolder(FolderDTO folderDTO);
    
    public FolderDTO updateFolder(Long id, FolderDTO folderDTO);

    void saveFolder(Folder folder);
    
    public void deleteFolder(Long folderId);
    
    public void deleteSubFolder(Long subFolderId);

	public FolderDTO getFolderByName(String name);

	public List<FolderDTO> getAllFoldersByProjectsAndContracts(List<String> project, List<String> contract, String userId);

	public List<FolderDTO> getAllFoldersByProjectsAndContracts(List<String> projects, List<String> contracts);

    List<Folder> searchFolders(String name);

    public List<Folder> getFolderTree();

    public List<FolderDTO> getChildFolders(Long parentId);
}
