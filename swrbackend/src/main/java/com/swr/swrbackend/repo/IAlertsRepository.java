package com.swr.swrbackend.repo;

import java.util.List;

import com.swr.swrbackend.DTO.Alerts;

public interface IAlertsRepository {

	List<Alerts> getAdminForms(Alerts aObj) throws Exception;

}
