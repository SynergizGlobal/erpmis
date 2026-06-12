package com.swr.swrbackend.repo;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Repository;

import okhttp3.OkHttpClient;
import okhttp3.MediaType;
import okhttp3.Request;
import okhttp3.RequestBody;
import okhttp3.Response;

@Repository
public class OpenAIRepository implements IOpenAIRepository {

    @Value("${openai.api.key}")
    private String apiKey;

    private static final String API_URL = "https://api.openai.com/v1/chat/completions";

    private static final MediaType JSON = MediaType.parse("application/json");

    @Override
    public String callOpenAI(String prompt) throws Exception {

        OkHttpClient client = new OkHttpClient();

        String requestBody = """
        {
          "model": "gpt-4o-mini",
          "messages": [
            {"role": "user", "content": "%s"}
          ],
          "temperature": 0
        }
        """.formatted(prompt.replace("\"", "\\\""));

        Request request = new Request.Builder()
                .url(API_URL)
                .addHeader("Authorization", "Bearer " + apiKey)
                .addHeader("Content-Type", "application/json")
                .post(RequestBody.create(requestBody, JSON))
                .build();

        try (Response response = client.newCall(request).execute()) {

            if (!response.isSuccessful()) {
                throw new RuntimeException("OpenAI API error: " + response);
            }

            return response.body().string();
        }
    }
}