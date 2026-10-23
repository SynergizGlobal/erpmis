package com.swr.swrbackend.controller;

import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.swr.swrbackend.DTO.ErrorResponse;
import com.swr.swrbackend.DTO.LoginRequest;
import com.swr.swrbackend.DTO.LoginResponse;
import com.swr.swrbackend.common.JwtUtil;
import com.swr.swrbackend.entity.User;
import com.swr.swrbackend.service.ILoginService;
import com.swr.swrbackend.service.IUserService;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;

@RestController
public class LoginController {
	
	@Autowired
	private ILoginService loginService;
	
	@Autowired
	IUserService userService;

	@PostMapping("/login")
	public ResponseEntity<?> login(@RequestBody LoginRequest loginRequest, HttpSession session) {
		try {
		

			User user = loginService.authenticate(loginRequest.getUserId(), loginRequest.getPassword());
	     
			System.out.println("LOGINN:"+ loginRequest.getUserId());

			session.setAttribute("user", user);
			session.setAttribute("userId", user.getUserId());
			session.setAttribute("userName", user.getUserName());
			session.setAttribute("emailId", user.getEmailId());
			session.setAttribute("userRoleNameFk", user.getUserRoleNameFk());
			session.setAttribute("userTypeFk", user.getUserTypeFk());
			session.setAttribute("departmentFk", user.getDepartmentFk());
			session.setAttribute("reportingToIdSrfk", user.getReportingToIdSrfk());
            session.setAttribute("designation", user.getDesignation());
            
			System.out.println("User ID: " + user.getUserId());
			System.out.println("Designation: " + user.getDesignation());
			loginService.updateSessionId(user.getUserId(), session.getId());

			LoginResponse response = new LoginResponse(user.getUserId(), user.getUserName(), user.getEmailId(), user.getUserRoleNameFk(),
					user.getUserTypeFk(), user.getDepartmentFk(),user.getDesignation());

			return ResponseEntity.ok(response);

		} catch (Exception e) {
			return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
					.body(new ErrorResponse("AUTHENTICATION_FAILED", e.getMessage()));

		} 
	}
	
	
	@GetMapping("/logout")
	public ResponseEntity<?> logout(HttpServletRequest request) {
	    try {
	        HttpSession session = request.getSession(false);

	        if (session != null) {
	            session.invalidate();
	        }

	        return ResponseEntity.ok(
	            new LoginResponse(
	                null, null, null, null, null, null, null
	            )
	        );

	    } catch (Exception e) {
	        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
	                .body(new ErrorResponse(
	                    "LOGOUT_ERROR",
	                    "Error occurred during logout"
	                ));
	    }
	}
	
	
	
	@GetMapping("/setsession")
    public void setsession(@RequestParam("token") String token, HttpSession session) {
    	String userId = JwtUtil.validateToken(token);
    	com.swr.swrbackend.entity.User user = userService.findById(userId).get();
    	session.setAttribute("user", user);
    }
	
	
	   @GetMapping("/getsession")
	    public Boolean getsession(HttpSession session) {
	    	//String userId = JwtUtil.validateToken(token);
	    	//User user = userService.findById(userId).get();
	    	User user = (User) session.getAttribute("user");
	    	if(user != null) {
	    		return Boolean.TRUE;
	    	}
	    	return Boolean.FALSE;
	    }
	   
	   
	   
	   
		@GetMapping("/session-check")
		public ResponseEntity<?> checkSession(HttpServletRequest request) {

		    HttpSession session = request.getSession(false);

		    if (session == null) {
		        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
		                .body(Map.of(
		                        "valid", false,
		                        "reason", "No active session"
		                ));
		    }

		    User user = (User) session.getAttribute("user");

		    if (user == null) {
		        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
		                .body(Map.of(
		                        "valid", false,
		                        "reason", "Session expired"
		                ));
		    }

		    return ResponseEntity.ok(Map.of(
		            "valid", true,
		            "userId", user.getUserId()
		    ));
		}
		
		
}
