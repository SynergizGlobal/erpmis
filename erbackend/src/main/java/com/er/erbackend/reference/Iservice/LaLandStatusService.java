package com.er.erbackend.reference.Iservice;

import com.er.erbackend.reference.model.Safety;
import com.er.erbackend.reference.model.TrainingType;

public interface LaLandStatusService {

	TrainingType getLandAcquisitionStatusDetails(TrainingType obj) throws Exception;

	boolean addLaStatus(Safety obj) throws Exception;

	boolean updatelandAcquisitionStatus(TrainingType obj) throws Exception;

	boolean deletelandAcquisitionStatus(TrainingType obj) throws Exception;

}
