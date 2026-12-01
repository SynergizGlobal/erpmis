package com.er.erbackend.service;

import java.util.List;

import com.er.erbackend.DTO.Messages;

public interface IMessageService {

	List<Messages> getMessages(Messages mObj) throws Exception;

}
