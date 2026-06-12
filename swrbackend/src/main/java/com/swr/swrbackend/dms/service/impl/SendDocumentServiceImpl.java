package com.swr.swrbackend.dms.service.impl;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import com.swr.swrbackend.dms.dto.DraftDataTableRequest;
import com.swr.swrbackend.dms.dto.DraftDataTableResponse;
import com.swr.swrbackend.dms.dto.DraftSendDocumentDTO;
import com.swr.swrbackend.dms.entity.SendDocument;
import com.swr.swrbackend.dms.repository.SendDocumentRepository;
import com.swr.swrbackend.dms.service.SendDocumentService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class SendDocumentServiceImpl implements SendDocumentService {
	
	@Autowired
	private SendDocumentRepository sendDocumentRepository;
	
	@Override
	public DraftDataTableResponse<DraftSendDocumentDTO> getDrafts(DraftDataTableRequest request, String userId) {
		int page = request.getStart() / request.getLength();
	    PageRequest pageRequest = PageRequest.of(page, request.getLength(), Sort.by(Sort.Direction.DESC, "updatedAt"));
 
	    org.springframework.data.domain.Page<SendDocument> resultPage = sendDocumentRepository.findByCreatedByAndStatus(userId, "Draft" ,pageRequest);
	    
	    List<DraftSendDocumentDTO> dtos = resultPage.getContent()
	            .stream()
	            .map(this::mapToDTO)
	            .toList();
	    
	    return new DraftDataTableResponse<>(
	        request.getDraw(),
	        sendDocumentRepository.countByCreatedByAndStatus(userId, "Draft"),
	        resultPage.getTotalElements(),
	        dtos
	    );
	}
	private DraftSendDocumentDTO mapToDTO(SendDocument entity) {
	    DraftSendDocumentDTO dto = new DraftSendDocumentDTO();
	    dto.setId(entity.getId());
	    dto.setSendTo(entity.getSendTo());
	    dto.setSendToUserId(entity.getSendToUserId());
	    dto.setSendCc(entity.getSendCc());
	    dto.setSendCcUserId(entity.getSendCcUserId());
	    dto.setSendSubject(entity.getSendSubject());
	    dto.setSendReason(entity.getSendReason());
	    dto.setResponseExpected(entity.getResponseExpected());
	    dto.setTargetResponseDate(entity.getTargetResponseDate());
	    dto.setAttachmentName(entity.getAttachmentName());
	    dto.setStatus(entity.getStatus());
	    dto.setCreatedBy(entity.getCreatedBy());
	    dto.setCreatedAt(entity.getCreatedAt());
	    dto.setDocId(entity.getDocument().getId());
	    return dto;
	}
 
}
