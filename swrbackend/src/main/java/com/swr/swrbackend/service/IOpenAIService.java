package com.swr.swrbackend.service;

public interface IOpenAIService {

    String generateSQL(String userInput) throws Exception;

}