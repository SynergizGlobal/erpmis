package com.er.erbackend.reference.Idao;

import com.er.erbackend.reference.model.TrainingType;

public interface UserTypeDao {
	
	public TrainingType getUserTypeDetails(TrainingType obj) throws Exception;

	public boolean addUserType(TrainingType obj) throws Exception;

	public boolean updateUserType(TrainingType obj) throws Exception;

	public boolean deleteUserType(TrainingType obj) throws Exception;

}
