package com.swr.swrbackend.repo;

import com.swr.swrbackend.DTO.FormHistory;

public interface FormsHistoryDao {
	public boolean saveFormHistory(FormHistory obj) throws Exception;

	boolean saveValidityFormHistory(FormHistory obj) throws Exception;

	//public boolean saveFormHistory(com.swr.swrbackend.DTO.FormHistory formHistory) throws Exception;

	boolean saveFormHistory(com.swr.swrbackend.reference.model.FormHistory obj) throws Exception;

	boolean saveValidityFormHistory(com.swr.swrbackend.reference.model.FormHistory obj) throws Exception;

    // boolean saveFormHistory(FormHistory obj) throws Exception;
	
}