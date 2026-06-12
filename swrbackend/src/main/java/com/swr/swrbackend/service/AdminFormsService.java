package com.swr.swrbackend.service;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.swr.swrbackend.DTO.Admin;
import com.swr.swrbackend.repo.IAdminFormsRepository;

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
