package com.er.erbackend.repo;

public interface IOpenAIRepository {

    String callOpenAI(String prompt) throws Exception;

}