package com.swr.swrbackend.service;

import java.util.List;

import com.swr.swrbackend.DTO.Alerts;

public interface IAlertsService {

	List<Alerts> getAdminForms(Alerts aObj) throws Exception;

}
