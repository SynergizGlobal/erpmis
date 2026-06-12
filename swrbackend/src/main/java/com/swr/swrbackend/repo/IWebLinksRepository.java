package com.swr.swrbackend.repo;

import java.util.List;

import com.swr.swrbackend.DTO.WebLinks;

public interface IWebLinksRepository {

	List<WebLinks> getWebLinks();

	List<WebLinks> getWebLinks(WebLinks obj) throws Exception;

	boolean updateWebLinks(WebLinks obj) throws Exception;

}
