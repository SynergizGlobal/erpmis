package com.er.erbackend.service;

import java.util.List;

import com.er.erbackend.DTO.WebLinks;

public interface IWebLinkService {

	public List<WebLinks> getWebLinks();

	public List<WebLinks> getWebLinks(WebLinks obj) throws Exception;

	public boolean updateWebLinks(WebLinks obj) throws Exception;

}
