package com.swr.swrbackend.reference.Idao;

import com.swr.swrbackend.reference.model.TrainingType;

public interface DesignFileTypeDao {

	TrainingType getDesignFileTypeDetails(TrainingType obj) throws Exception;

	boolean addDesignFileType(TrainingType obj) throws Exception;

	boolean updateDesignFileType(TrainingType obj) throws Exception;

	boolean deleteDesignFileType(TrainingType obj) throws Exception;

}
