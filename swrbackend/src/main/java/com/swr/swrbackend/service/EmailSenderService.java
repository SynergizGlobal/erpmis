package com.swr.swrbackend.service;

import com.swr.swrbackend.DTO.Issue;
import com.swr.swrbackend.DTO.Mail;

public interface EmailSenderService {
    void sendEmail(String toEmail, String subject, String body);
    
    public void sendEmailWithIssueStatusAlert(
            Mail mail,
            Issue iObj,
            String today_date,
            String current_year
    ) throws Exception;


}
