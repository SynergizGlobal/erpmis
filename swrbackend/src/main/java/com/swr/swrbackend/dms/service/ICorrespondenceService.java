package com.swr.swrbackend.dms.service;

import java.util.List;

import java.util.Map;

import com.swr.swrbackend.dms.dto.CorrespondenceDraftGridDTO;
import com.swr.swrbackend.dms.dto.CorrespondenceGridDTO;
import com.swr.swrbackend.dms.dto.CorrespondenceLetterProjection;
import com.swr.swrbackend.dms.dto.CorrespondenceLetterViewDto;
import com.swr.swrbackend.dms.dto.CorrespondenceUploadLetter;
import com.swr.swrbackend.dms.dto.DraftDataTableRequest;
import com.swr.swrbackend.dms.dto.DraftDataTableResponse;
import com.swr.swrbackend.dms.entity.CorrespondenceLetter;
import com.swr.swrbackend.dms.entity.SendCorrespondenceLetter;
import com.swr.swrbackend.entity.User;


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
