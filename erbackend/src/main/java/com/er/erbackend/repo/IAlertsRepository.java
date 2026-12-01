package com.er.erbackend.repo;

import java.util.List;

import com.er.erbackend.DTO.Alerts;

public interface IAlertsRepository {

	List<Alerts> getAdminForms(Alerts aObj) throws Exception;

}
