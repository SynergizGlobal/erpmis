package com.er.erbackend.repo;

import java.util.List;

import com.er.erbackend.DTO.Messages;

public interface IMessageRepository {

	List<Messages> getMessages(Messages mObj) throws Exception;

}
