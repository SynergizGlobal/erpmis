package com.swr.swrbackend.repo;

import java.util.List;

import com.swr.swrbackend.DTO.Messages;

public interface IMessageRepository {

	List<Messages> getMessages(Messages mObj) throws Exception;

}
