package com.er.erbackend;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class ErbackendApplication {

	public static void main(String[] args) {
		SpringApplication.run(ErbackendApplication.class, args);
	}

}