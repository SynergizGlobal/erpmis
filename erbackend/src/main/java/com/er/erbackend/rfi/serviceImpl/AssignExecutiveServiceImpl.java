package com.er.erbackend.rfi.serviceImpl;

import java.util.Collections;
import java.util.List;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.er.erbackend.rfi.dto.AssignExecutiveRequest;
import com.er.erbackend.rfi.dto.AssignExecutiveResponse;
import com.er.erbackend.rfi.entity.AssignExecutiveLog;
import com.er.erbackend.rfi.repository.AssignExecutiveLogRepository;
import com.er.erbackend.rfi.repository.RFIRepository;
import com.er.erbackend.rfi.service.AssignExecutiveService;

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
@Transactional
public void assignExecutivesAndSaveLogs(
        List<Long> rfiIds,
        AssignExecutiveRequest request,
        List<AssignExecutiveLog> logs) {

    // Update all matching RFIs together
    if (rfiIds != null && !rfiIds.isEmpty()) {

        String executives = String.join(
                ",",
                request.getAssignedPersonClient()
        );

        rfiRepository.bulkUpdateAssignedExecutive(
                request.getUserId(),
                request.getDepartment(),
                executives,
                rfiIds
        );
    }

    // Save all assignment logs together
    if (logs != null && !logs.isEmpty()) {
        assignExecutiveRepository.saveAll(logs);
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

        return mapAssignmentRows(
            assignExecutiveRepository.findLatestAssignments()
        );
    }

    @Override
    public List<AssignExecutiveResponse> getAssignmentsByContractIds(
            List<String> contractIds) {

        if (contractIds == null || contractIds.isEmpty()) {
            return Collections.emptyList();
        }

        return mapAssignmentRows(
            assignExecutiveRepository.findLatestAssignmentsByContractIds(
                contractIds
            )
        );
    }

    private List<AssignExecutiveResponse> mapAssignmentRows(
            List<Object[]> rows) {

        return rows.stream()
            .map(row -> new AssignExecutiveResponse(
                row[0] != null ? ((Number) row[0]).longValue() : null,
                row[1] != null ? row[1].toString() : null,
                row[2] != null ? row[2].toString() : null,
                row[3] != null ? row[3].toString() : null,
                row[4] != null ? row[4].toString() : null,
                row[5] != null ? row[5].toString() : null
            ))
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
