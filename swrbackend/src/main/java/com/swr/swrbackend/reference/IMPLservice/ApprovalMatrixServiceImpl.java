package com.swr.swrbackend.reference.IMPLservice;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.swr.swrbackend.reference.Idao.ApprovalMatrixDao;
import com.swr.swrbackend.reference.Iservice.ApprovalMatrixService;
import com.swr.swrbackend.reference.model.TrainingType;

@Service
public class ApprovalMatrixServiceImpl implements ApprovalMatrixService {

	@Autowired
	ApprovalMatrixDao dao;
	
    @Override
    public TrainingType getApprovalMatrixDetails(TrainingType obj) throws Exception {
    	return dao.getApprovalMatrixDetails(obj);
    }
    @Override
    public TrainingType getDrawingTypeDetails(TrainingType obj) throws Exception {
    	return dao.getDrawingTypeDetails(obj);
    }
    
    @Override
    public int insertApprovalMatrix(TrainingType obj) throws Exception {
        return dao.insertApprovalMatrix(obj);
    }

//    @Override
//    public boolean addApprovalMatrix(TrainingType obj) throws Exception {
//    	return dao.addApprovalMatrix(obj);
//    }
    
    @Override
    public void updateApprovalMatrixStatus(TrainingType obj) throws Exception {
       dao.updateApprovalMatrixStatus(obj);
    }
    
    @Override
    public List<String> getLockedApprovalAuthorities() throws Exception {
    	dao.getLockedApprovalAuthorities();
    	return null;
    }

//    @Override
//    public boolean updateApprovalMatrix(TrainingType obj) throws Exception {
//    	return dao.updateApprovalMatrix(obj);
//    }

//    @Override
//    public boolean deleteApprovalMatrix(TrainingType obj) throws Exception {
//    	return dao.deleteApprovalMatrix(obj);
//    }
//@Override
//public boolean updateApprovalMatrix(TrainingType obj) throws Exception {
//	// TODO Auto-generated method stub
//	return false;
//}

}
