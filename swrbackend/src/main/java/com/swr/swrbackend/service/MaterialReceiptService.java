/*
 * package com.swr.swrbackend.service;
 * 
 * import com.swr.swrbackend.DTO.MaterialReceiptRequest; import
 * com.swr.swrbackend.DTO.MaterialReceiptReviewRequest; import
 * com.swr.swrbackend.qualitytest.entity.MaterialReceipt;
 * 
 * import java.util.List;
 * 
 * public interface MaterialReceiptService {
 * 
 *//** Contractor creates a Material Receipt with one or more line items. */
/*
 * MaterialReceipt createReceipt(MaterialReceiptRequest request);
 * 
 * MaterialReceipt getById(Long id);
 * 
 * List<MaterialReceipt> getByProjectAndContract(Long projectId, Long
 * contractId);
 * 
 *//**
	 * Engineer reviews and accepts/rejects each item. Accepted quantities feed the
	 * Test Generation Engine automatically as part of this call.
	 *//*
		 * MaterialReceipt reviewReceipt(Long receiptId, MaterialReceiptReviewRequest
		 * request); }
		 */