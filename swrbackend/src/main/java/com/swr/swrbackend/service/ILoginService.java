package com.swr.swrbackend.service;

import com.swr.swrbackend.entity.User;

public interface ILoginService {
	public User authenticate(String userId, String password) throws Exception;
	public void updateSessionId(String userId, String sessionId);
}
