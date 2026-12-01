package com.er.erbackend.service;

import java.util.List;

import com.er.erbackend.DTO.Forms;
import com.er.erbackend.entity.User;

public interface IFormsService {
	List<Forms> getUpdateForms(User user);

	List<Forms> getReportForms(User user);
}
