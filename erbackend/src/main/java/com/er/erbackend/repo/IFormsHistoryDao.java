package com.er.erbackend.repo;

import com.er.erbackend.DTO.FormHistory;

public interface IFormsHistoryDao {

	public boolean saveFormHistory(FormHistory obj) throws Exception;

	boolean saveValidityFormHistory(FormHistory obj) throws Exception;

}
