package com.er.erbackend.dms.service;

import com.er.erbackend.dms.dto.DraftDataTableRequest;
import com.er.erbackend.dms.dto.DraftDataTableResponse;
import com.er.erbackend.dms.dto.DraftSendDocumentDTO;

public interface SendDocumentService {
    	public DraftDataTableResponse<DraftSendDocumentDTO> getDrafts(DraftDataTableRequest request, String userId);

}
