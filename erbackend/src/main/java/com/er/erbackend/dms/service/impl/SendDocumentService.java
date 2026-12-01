package com.er.erbackend.dms.service.impl;

import com.er.erbackend.dms.dto.DraftDataTableRequest;
import com.er.erbackend.dms.dto.DraftDataTableResponse;
import com.er.erbackend.dms.dto.DraftSendDocumentDTO;

interface SendDocumentService {

    DraftDataTableResponse<DraftSendDocumentDTO> getDrafts(DraftDataTableRequest request, String userId);

}
