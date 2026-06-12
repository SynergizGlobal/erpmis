package com.swr.swrbackend.reference.Iservice;

import com.swr.swrbackend.reference.model.TrainingType;

public interface LAFileTypeService {

	TrainingType getLAFileTypeDetails(TrainingType obj) throws Exception;

	boolean addLAFileType(TrainingType obj) throws Exception;

	boolean updateLAFileType(TrainingType obj) throws Exception;

	boolean deleteLAFileType(TrainingType obj) throws Exception;

}
