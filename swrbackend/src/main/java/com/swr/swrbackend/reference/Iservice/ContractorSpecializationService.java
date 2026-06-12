package com.swr.swrbackend.reference.Iservice;



import java.util.List;
import com.swr.swrbackend.reference.model.TrainingType;


public interface ContractorSpecializationService {
	
	public List<TrainingType> getContractorSpecializationsList() throws Exception;

	public boolean addContractorSpecialization(TrainingType obj) throws Exception;

	public TrainingType getContractorSpecializationDetails(TrainingType obj) throws Exception;

	public boolean updateContractorSpecialization(TrainingType obj) throws Exception;

	public boolean deleteContractorSpecialization(TrainingType obj) throws Exception;

}
