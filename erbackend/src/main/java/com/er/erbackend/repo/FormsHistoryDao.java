package com.er.erbackend.repo;

import com.er.erbackend.DTO.FormHistory;

public interface FormsHistoryDao {
	public boolean saveFormHistory(FormHistory obj) throws Exception;

	boolean saveValidityFormHistory(FormHistory obj) throws Exception;

	//public boolean saveFormHistory(com.er.erbackend.DTO.FormHistory formHistory) throws Exception;

	boolean saveFormHistory(com.er.erbackend.reference.model.FormHistory obj) throws Exception;

	boolean saveValidityFormHistory(com.er.erbackend.reference.model.FormHistory obj) throws Exception;

    // boolean saveFormHistory(FormHistory obj) throws Exception;
	
}