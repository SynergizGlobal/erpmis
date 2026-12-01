package com.er.erbackend.dms.service;

import java.util.List;

import java.util.Map;

import com.er.erbackend.dms.dto.CorrespondenceDraftGridDTO;
import com.er.erbackend.dms.dto.CorrespondenceGridDTO;
import com.er.erbackend.dms.dto.CorrespondenceLetterProjection;
import com.er.erbackend.dms.dto.CorrespondenceLetterViewDto;
import com.er.erbackend.dms.dto.CorrespondenceUploadLetter;
import com.er.erbackend.dms.dto.DraftDataTableRequest;
import com.er.erbackend.dms.dto.DraftDataTableResponse;
import com.er.erbackend.dms.entity.CorrespondenceLetter;
import com.er.erbackend.dms.entity.SendCorrespondenceLetter;
import com.er.erbackend.entity.User;


public interface ICorrespondenceService {


    CorrespondenceLetter saveLetter(CorrespondenceUploadLetter dto, String baseUrl, String loggedUserId, String loggedUserName, String userRole) throws Exception;

    List<CorrespondenceLetterProjection> getLettersByAction(String action);

    public List<String> findReferenceLetters(String query);

    public CorrespondenceLetterViewDto getCorrespondenceWithFiles(Long id);

    List<CorrespondenceLetter> getFiltered(CorrespondenceLetter letter);

    public CorrespondenceLetterViewDto getCorrespondenceWithFilesByLetterNumber(String letterNumber);

    List<Map<String, Object>> fetchDynamic(List<String> fields, boolean distinct);

    List<CorrespondenceLetter> search(CorrespondenceLetter letter);

    List<CorrespondenceGridDTO> getFilteredCorrespondence(Map<Integer, List<String>> columnFilters, int start,
                                                          int length, User user);
    DraftDataTableResponse<CorrespondenceDraftGridDTO> getDrafts(DraftDataTableRequest request, String userId);
    long countFilteredCorrespondence(Map<Integer, List<String>> columnFilters, User user);

    long countAllCorrespondence(User user);

    List<String> findAllCategory();

    List<String> findGroupedCategory(String userId);

    List<String> findAllLetterNumbers();

    List<String> findGroupedLetterNumbers(String userId);

    List<String> findAllFrom();

    List<String> findGroupedFrom(String userId);

    List<String> findAllSubject();

    List<String> findGroupedSubject(String userId);

    List<String> findAllRequiredResponse();

    List<String> findGroupedRequiredResponse(String userId);

    List<String> findAllDueDates();

    List<String> findGroupedDueDates(String userId);

    List<String> findAllProjectNames();

    List<String> findGroupedProjectNames(String userId);

    List<String> findAllContractNames();

    List<String> findGroupedContractNames(String userId);

    List<String> findAllStatus();

    List<String> findGroupedStatus(String userId);

    List<String> findAllDepartment();

    List<String> findGroupedDepartment(String userId);

    List<String> findAllAttachment();

    List<String> findGroupedAttachment(String userId);

    List<String> findAllTypesOfMail();

    List<String> findGroupedTypesOfMail(String userId);

    List<String> findAllToSend();

    List<String> findGroupedToSend(String userId);
    
    public List<CorrespondenceGridDTO> getFilteredCorrespondenceNative(
	        Map<Integer, List<String>> columnFilters, int start, int length, User user);

	long getFilteredCorrespondenceNativeCount(Map<Integer, List<String>> columnFilters, User user);

	CorrespondenceLetter getCorrespondeneceById(Long correspondenceId);

	List<SendCorrespondenceLetter> getSendCorrespondeneceById(Long correspondenceId);

	List<String> searchReferenceLetters(String query);
}
