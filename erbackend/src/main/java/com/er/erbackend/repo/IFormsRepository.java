package com.er.erbackend.repo;

import java.util.List;

import com.er.erbackend.DTO.Forms;
import com.er.erbackend.entity.User;

public interface IFormsRepository {
	List<Forms> getUpdateForms(User user);

	List<Forms> getReportForms(User user);
}
