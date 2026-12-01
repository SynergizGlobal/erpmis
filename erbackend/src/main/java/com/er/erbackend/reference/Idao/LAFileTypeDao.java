package com.er.erbackend.reference.Idao;

import com.er.erbackend.reference.model.TrainingType;

public interface LAFileTypeDao {

	TrainingType getLAFileTypeDetails(TrainingType obj) throws Exception;

	boolean addLAFileType(TrainingType obj) throws Exception;

	boolean updateLAFileType(TrainingType obj) throws Exception;

	boolean deleteLAFileType(TrainingType obj) throws Exception;

}
