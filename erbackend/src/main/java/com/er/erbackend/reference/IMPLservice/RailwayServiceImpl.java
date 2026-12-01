package com.er.erbackend.reference.IMPLservice;

import java.util.List;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import com.er.erbackend.reference.Idao.RailwayDao;
import com.er.erbackend.reference.Iservice.RailwayService;
import com.er.erbackend.reference.model.Risk;
import com.er.erbackend.reference.model.TrainingType;
@Service
public class RailwayServiceImpl implements RailwayService{

	@Autowired
	RailwayDao dao;

	@Override
	public List<Risk> getRailwayList() throws Exception {
		return dao.getRailwayList();
	}

	@Override
	public boolean addRailway(Risk obj) throws Exception {
		return dao.addRailway(obj);
	}

	@Override
	public TrainingType getRailwayDetails(TrainingType obj) throws Exception {
		return dao.getRailwayDetails(obj);
	}

	@Override
	public boolean updateRailway(TrainingType obj) throws Exception {
		return dao.updateRailway(obj);
	}

	@Override
	public boolean deleteRailway(TrainingType obj) throws Exception {
		return dao.deleteRailway(obj);
	}
}
