package com.swr.swrbackend.reference.Idao;

import java.util.List;

import com.swr.swrbackend.reference.model.TrainingType;

public interface ApprovalMatrixDao {

		TrainingType getApprovalMatrixDetails(TrainingType obj) throws Exception;

		TrainingType getDrawingTypeDetails(TrainingType obj) throws Exception;

//		boolean addApprovalMatrix(TrainingType obj) throws Exception;

//		boolean updateApprovalMatrix(TrainingType obj) throws Exception;

//		boolean deleteApprovalMatrix(TrainingType obj) throws Exception;

		void updateApprovalMatrixStatus(TrainingType obj) throws Exception;
		
		 int insertApprovalMatrix(TrainingType obj) throws Exception;
		 
		 List<String> getLockedApprovalAuthorities() throws Exception;
		 


}
