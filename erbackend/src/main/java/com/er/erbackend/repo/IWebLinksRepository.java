package com.er.erbackend.repo;

import java.util.List;

import com.er.erbackend.DTO.WebLinks;

public interface IWebLinksRepository {

	List<WebLinks> getWebLinks();

	List<WebLinks> getWebLinks(WebLinks obj) throws Exception;

	boolean updateWebLinks(WebLinks obj) throws Exception;

}
