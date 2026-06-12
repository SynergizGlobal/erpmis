 package com.swr.swrbackend.reference.Iservice;

import com.swr.swrbackend.reference.model.TrainingType;

public interface PurposeOfSubmissionService {

	TrainingType getPurposeOfSubmissionDetails(TrainingType obj) throws Exception;

	boolean addPurposeOfSubmission(TrainingType obj) throws Exception;

	boolean updatePurposeOfSubmission(TrainingType obj) throws Exception;

	boolean deletePurposeOfSubmission(TrainingType obj) throws Exception;

}
