package com.swr.swrbackend.reference.Idao;

import java.util.List;

import com.swr.swrbackend.reference.model.Safety;

public interface UtilityExecutionAgencyDao {

	public List<Safety> getUtilityExecutionAgencysList() throws Exception;
	public Safety getUtilityExecutionAgencysList(Safety obj) throws Exception;

	public boolean addUtilityExecutionAgency(Safety obj) throws Exception;
	public boolean updateUtilityExecutionAgency(Safety obj) throws Exception;
	public boolean deleteUtilityExecutionAgency(Safety obj) throws Exception;
}