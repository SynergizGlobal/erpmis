package com.er.erbackend.reference.Idao;

import com.er.erbackend.reference.model.TrainingType;

public interface YesOrNoStatusDao {

	public TrainingType getYesOrNoStatusDetails(TrainingType obj) throws Exception;

	public boolean addYesOrNoStatus(TrainingType obj) throws Exception;

	public boolean updateYesOrNoStatus(TrainingType obj) throws Exception;

	public boolean deleteYesOrNoStatus(TrainingType obj) throws Exception;

}
