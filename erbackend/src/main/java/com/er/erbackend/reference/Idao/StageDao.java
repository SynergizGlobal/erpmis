package com.er.erbackend.reference.Idao;

import com.er.erbackend.reference.model.TrainingType;

public interface StageDao {

	TrainingType getStageDetails(TrainingType obj) throws Exception;

	boolean addStage(TrainingType obj) throws Exception;

	boolean updateStage(TrainingType obj) throws Exception;

	boolean deleteStage(TrainingType obj) throws Exception;

}
