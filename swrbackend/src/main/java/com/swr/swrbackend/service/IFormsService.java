package com.swr.swrbackend.service;

import java.util.List;

import com.swr.swrbackend.DTO.Forms;
import com.swr.swrbackend.entity.User;

public interface IFormsService {
	List<Forms> getUpdateForms(User user);

	List<Forms> getReportForms(User user);
}
