package com.swr.swrbackend.service;

import java.util.List;

import com.swr.swrbackend.DTO.Messages;

public interface IMessageService {

	List<Messages> getMessages(Messages mObj) throws Exception;

}
