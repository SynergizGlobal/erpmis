package com.swr.swrbackend.repo;

import com.swr.swrbackend.DTO.FormHistory;

public interface IFormsHistoryDao {

	public boolean saveFormHistory(FormHistory obj) throws Exception;

	boolean saveValidityFormHistory(FormHistory obj) throws Exception;

}
