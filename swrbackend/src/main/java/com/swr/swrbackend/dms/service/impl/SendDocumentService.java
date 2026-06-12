package com.swr.swrbackend.dms.service.impl;

import com.swr.swrbackend.dms.dto.DraftDataTableRequest;
import com.swr.swrbackend.dms.dto.DraftDataTableResponse;
import com.swr.swrbackend.dms.dto.DraftSendDocumentDTO;

interface SendDocumentService {

    DraftDataTableResponse<DraftSendDocumentDTO> getDrafts(DraftDataTableRequest request, String userId);

}
