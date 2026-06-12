package com.swr.swrbackend.reference.Iservice;

import com.swr.swrbackend.reference.model.TrainingType;

public interface StageService {

	TrainingType getStageDetails(TrainingType obj) throws Exception;

	boolean addStage(TrainingType obj) throws Exception;

	boolean updateStage(TrainingType obj) throws Exception;

	boolean deleteStage(TrainingType obj) throws Exception;

}
