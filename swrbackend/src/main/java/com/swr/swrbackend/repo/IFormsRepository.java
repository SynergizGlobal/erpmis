package com.swr.swrbackend.repo;

import java.util.List;

import com.swr.swrbackend.DTO.Forms;
import com.swr.swrbackend.entity.User;

public interface IFormsRepository {
	List<Forms> getUpdateForms(User user);

	List<Forms> getReportForms(User user);
}
