package com.er.erbackend.reference.Idao;

import java.util.List;

import com.er.erbackend.reference.model.Safety;

public interface UtilityAlignmentDao {

	public List<Safety> getUtilityAlignmentsList() throws Exception;

	public boolean addUtilityAlignment(Safety obj) throws Exception;
}