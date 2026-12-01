package com.er.erbackend.service;

import java.util.List;

import com.er.erbackend.DTO.Alerts;

public interface IAlertsService {

	List<Alerts> getAdminForms(Alerts aObj) throws Exception;

}
