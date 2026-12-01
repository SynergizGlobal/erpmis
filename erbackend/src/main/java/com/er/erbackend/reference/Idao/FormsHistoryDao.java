package com.er.erbackend.reference.Idao;

import com.er.erbackend.reference.model.FormHistory;


public interface FormsHistoryDao {
	public boolean saveFormHistory(FormHistory obj) throws Exception;

	boolean saveValidityFormHistory(FormHistory obj) throws Exception;
}
