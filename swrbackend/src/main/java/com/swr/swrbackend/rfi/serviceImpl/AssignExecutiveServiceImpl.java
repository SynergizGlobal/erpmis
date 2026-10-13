package com.swr.swrbackend.rfi.serviceImpl;

import java.util.List;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.swr.swrbackend.rfi.dto.AssignExecutiveRequest;
import com.swr.swrbackend.rfi.dto.AssignExecutiveResponse;
import com.swr.swrbackend.rfi.entity.AssignExecutiveLog;
import com.swr.swrbackend.rfi.repository.AssignExecutiveLogRepository;
import com.swr.swrbackend.rfi.repository.RFIRepository;
import com.swr.swrbackend.rfi.service.AssignExecutiveService;

import jakarta.transaction.Transactional;

@Service
public class AssignExecutiveServiceImpl implements  AssignExecutiveService {
	
    @Autowired
    private AssignExecutiveLogRepository assignExecutiveRepository;
    
    @Autowired
    private RFIRepository rfiRepository;
   
    @Override
    public List<Long> getFilteredOpenedRfiIds(String structureType, String structure,String ContractId) {
        return assignExecutiveRepository.getRfiIdsByStructureTypeAndStructure(structureType, structure,ContractId);
    }

@Override
@Transactional
public void assignExecutives(List<Long> ids, AssignExecutiveRequest request) {

    if (!ids.isEmpty()) {

        String executives = String.join(
                ",",
                request.getAssignedPersonClient()
        );

        rfiRepository.bulkUpdateAssignedExecutive(
                request.getUserId(),
                request.getDepartment(),
                executives,
                ids
        );
    }
}

    @Override
    public boolean saveAssignment(AssignExecutiveLog log) {
        try {
            assignExecutiveRepository.save(log);
            return true;
        } catch (Exception e) {
            e.printStackTrace();
            return false;
        }
    }

	@Override
	public List<AssignExecutiveResponse> getAllAssignments() {
	    return assignExecutiveRepository.findLatestAssignments()
	            .stream()
	            .map(log -> new AssignExecutiveResponse(
	            		log.getId(),
	                    log.getContract(),
	                    log.getStructureType(),
	                    log.getStructure(),
	                    log.getAssignedPersonClient()))
	            .collect(Collectors.toList());
	}


	
	@Override
	public boolean deleteAssignExecutiveLog(Long id) {
	    if (id == null) {
	        return false;
	    }

	    int count = assignExecutiveRepository
	            .deleteAssignExecutiveLogById(id);

	    return count > 0;
	}


}
