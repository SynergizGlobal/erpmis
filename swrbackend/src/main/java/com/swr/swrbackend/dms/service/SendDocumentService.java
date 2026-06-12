package com.swr.swrbackend.dms.service;

import com.swr.swrbackend.dms.dto.DraftDataTableRequest;
import com.swr.swrbackend.dms.dto.DraftDataTableResponse;
import com.swr.swrbackend.dms.dto.DraftSendDocumentDTO;

public interface SendDocumentService {
    	public DraftDataTableResponse<DraftSendDocumentDTO> getDrafts(DraftDataTableRequest request, String userId);

}
