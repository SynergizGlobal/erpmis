package com.swr.swrbackend.rdso.service;

import jakarta.servlet.http.HttpSession;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import com.swr.swrbackend.entity.User;

@Service
public class RdsoAuthorizationService {
    public User requireAuthenticated(HttpSession session) {
        User user = (User) session.getAttribute("user");
        if (user == null) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Login required");
        return user;
    }
    public User requireItAdmin(HttpSession session) {
        User user = requireAuthenticated(session);
        if (!"IT Admin".equalsIgnoreCase(user.getUserRoleNameFk())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "IT Admin role required");
        }
        return user;
    }
}
