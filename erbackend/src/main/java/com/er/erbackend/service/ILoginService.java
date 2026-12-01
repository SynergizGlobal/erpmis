package com.er.erbackend.service;

import com.er.erbackend.entity.User;

public interface ILoginService {
	public User authenticate(String userId, String password) throws Exception;
	public void updateSessionId(String userId, String sessionId);
}
