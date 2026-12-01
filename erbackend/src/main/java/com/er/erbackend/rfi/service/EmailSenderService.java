package com.er.erbackend.rfi.service;

public interface EmailSenderService {
    void sendEmail(String toEmail, String subject, String body);


}
