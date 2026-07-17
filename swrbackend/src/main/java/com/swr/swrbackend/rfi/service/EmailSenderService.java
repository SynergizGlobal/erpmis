package com.swr.swrbackend.rfi.service;

public interface EmailSenderService {
    void sendEmail(String toEmail, String subject, String body);


}
