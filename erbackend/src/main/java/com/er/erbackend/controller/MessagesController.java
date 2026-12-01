package com.er.erbackend.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.er.erbackend.DTO.Alerts;
import com.er.erbackend.DTO.Messages;
import com.er.erbackend.entity.User;
import com.er.erbackend.service.IAlertsService;
import com.er.erbackend.service.IMessageService;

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
