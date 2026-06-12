package com.swr.swrbackend.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class TestController {
    @GetMapping("/api/test")
    public String sayHello() {
        return "Hello from Spring Boot Backend!";
    }
}
