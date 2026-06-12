package com.swr.swrbackend.controller;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.swr.swrbackend.DTO.RedirectResponse;
import com.swr.swrbackend.common.JwtUtil;
import com.swr.swrbackend.entity.User;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;

@RestController
@RequestMapping("/rfi")
public class RFIController {
	
	@Value("${rfiSystem.home.url}")
	private String rfiSystemUrl;
	
	@Value("${dms.qa.home.url}")
	private String rfiSystemQaUrl;
	

	@GetMapping("/redirect")
	public ResponseEntity<?> redirectToRFI(HttpSession session) {
	    try {
	        User user = (User) session.getAttribute("user");

	        if (user == null) {
	            return ResponseEntity.status(401).body("User not authenticated");
	        }

	        // userId as subject — matches RFI's setsession expectation
	        String token = JwtUtil.generateToken(user.getUserId());

	        // Points to RFI's setsession endpoint
	        String redirectUrl = rfiSystemUrl + "setsession?token=" + token;

	        return ResponseEntity.ok(new RedirectResponse(redirectUrl));

	    } catch (Exception e) {
	        return ResponseEntity.status(500).body("Error: " + e.getMessage());
	    }
	}}
//	@GetMapping(value="/rfiSystem")
//	public ResponseEntity<Void> redirectToDMS(HttpSession session, HttpServletRequest request) {
//		String user_Id = (String) session.getAttribute("USER_ID"); // or from Spring Security
// 
//	    String token = JwtUtil.generateToken(user_Id);
// 
//	    URI redirectUri = null;
//	    if(request.getContextPath().contains("pmis_qa"))
//	    	redirectUri = URI.create(rfiSystemQaUrl + "?token=" + token);
//	    else 
//	    	redirectUri = URI.create(rfiSystemUrl + "?token=" + token);
//	    return ResponseEntity.status(HttpStatus.FOUND)
//	            .location(redirectUri)
//	            .build();
//	}

