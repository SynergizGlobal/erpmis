package com.er.erbackend.reference.Iservice;

import com.er.erbackend.reference.model.TrainingType;

public interface SubmittedService {

	TrainingType getSubmittedDetails(TrainingType obj) throws Exception;

	boolean addSubmitted(TrainingType obj) throws Exception;

	boolean updateSubmitted(TrainingType obj) throws Exception;

	boolean deleteSubmitted(TrainingType obj) throws Exception;

}
