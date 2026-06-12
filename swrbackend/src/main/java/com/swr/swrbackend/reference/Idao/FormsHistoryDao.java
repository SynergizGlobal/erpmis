package com.swr.swrbackend.reference.Idao;

import com.swr.swrbackend.reference.model.FormHistory;


public interface FormsHistoryDao {
	public boolean saveFormHistory(FormHistory obj) throws Exception;

	boolean saveValidityFormHistory(FormHistory obj) throws Exception;
}
