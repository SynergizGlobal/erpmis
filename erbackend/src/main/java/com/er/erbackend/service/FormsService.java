package com.er.erbackend.service;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.er.erbackend.DTO.Forms;
import com.er.erbackend.entity.User;
import com.er.erbackend.repo.IFormsRepository;

@Service
public class FormsService implements IFormsService{
	@Autowired
	private IFormsRepository formsRepository;
	@Override
	public List<Forms> getUpdateForms(User user) {
		// TODO Auto-generated method stub
		return formsRepository.getUpdateForms(user);
	}
	@Override
	public List<Forms> getReportForms(User user) {
		// TODO Auto-generated method stub
		return formsRepository.getReportForms(user);
	}

}
