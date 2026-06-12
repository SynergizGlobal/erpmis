package com.swr.swrbackend.repo;

public interface IOpenAIRepository {

    String callOpenAI(String prompt) throws Exception;

}