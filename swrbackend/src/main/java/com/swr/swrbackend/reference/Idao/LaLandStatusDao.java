package com.swr.swrbackend.reference.Idao;

import com.swr.swrbackend.reference.model.Safety;
import com.swr.swrbackend.reference.model.TrainingType;

public interface LaLandStatusDao {

	TrainingType getLandAcquisitionStatusDetails(TrainingType obj) throws Exception;

	boolean addLaStatus(Safety obj) throws Exception;

	boolean updatelandAcquisitionStatus(TrainingType obj) throws Exception;

	boolean deletelandAcquisitionStatus(TrainingType obj) throws Exception;

}
