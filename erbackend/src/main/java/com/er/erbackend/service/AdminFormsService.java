package com.er.erbackend.service;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.er.erbackend.DTO.Admin;
import com.er.erbackend.repo.IAdminFormsRepository;

@Service
public class AdminFormsService implements IAdminFormsService {

	@Autowired
	private IAdminFormsRepository adminFormsRepository;
	@Override
	public List<Admin> getAdminForms() {
		// TODO Auto-generated method stub
		return adminFormsRepository.getAdminForms();
	}

}
