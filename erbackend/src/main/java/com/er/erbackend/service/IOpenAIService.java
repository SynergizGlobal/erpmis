package com.er.erbackend.service;

public interface IOpenAIService {

    String generateSQL(String userInput) throws Exception;

}