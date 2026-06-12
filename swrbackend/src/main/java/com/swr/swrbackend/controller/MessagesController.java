package com.swr.swrbackend.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.swr.swrbackend.DTO.Alerts;
import com.swr.swrbackend.DTO.Messages;
import com.swr.swrbackend.entity.User;
import com.swr.swrbackend.service.IAlertsService;
import com.swr.swrbackend.service.IMessageService;

import jakarta.servlet.http.HttpSession;

@RestController
@RequestMapping("/messages")
public class MessagesController {
	@Autowired
	private IMessageService messageService;
	
	/*@GetMapping("/api/getMessages")
	List<Messages> getMessages(HttpSession session) throws Exception{
		User user = (User) session.getAttribute("user");
		Messages mObj = new Messages();
		mObj.setUser_id_fk(user.getUserId());
		return messageService.getMessages(mObj);
	}*/
}
