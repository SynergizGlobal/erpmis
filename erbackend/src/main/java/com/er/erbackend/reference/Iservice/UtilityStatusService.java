package com.er.erbackend.reference.Iservice;

import java.util.List;

import com.er.erbackend.reference.model.Safety;

public interface UtilityStatusService {


	public List<Safety> getUtilityStatusList() throws Exception;
	public Safety getUtilityStatusList(Safety obj) throws Exception;

	public boolean addUtilityStatus(Safety obj) throws Exception;
	public boolean updateUtilityStatus(Safety obj) throws Exception;
	public boolean deleteUtilityStatus(Safety obj) throws Exception;
}
