package com.er.erbackend.service;

import java.security.SecureRandom;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import com.er.erbackend.DTO.ForgetApiResp;
import com.er.erbackend.config.EncryptDecrypt;
import com.er.erbackend.entity.User;
import com.er.erbackend.repo.LoginRepository;


@Service
public class ForgotPasswordServiceImpl implements ForgotPasswordService {

    @Autowired
    private LoginRepository loginRepo;

    @Autowired
    private EmailSenderService emailSenderService;

    private Map<String, OtpData> otpStore = new HashMap<>();

    private Set<String> verifiedEmails = new HashSet<>();

    private static class OtpData {
        String otp;
        long expiryTime;

        OtpData(String otp, long expiryTime) {
            this.otp = otp;
            this.expiryTime = expiryTime;
        }
    }

    @Override
    public ForgetApiResp sendOtp(String email) {

        List<User> users = loginRepo.findByEmailId(email);

        if (users.isEmpty()) {
            return new ForgetApiResp(false, "Email ID not found");
        }

        if (users.size() > 1) {
            return new ForgetApiResp(false, "Multiple users found with this email. Contact admin.");
        }

        String otp = String.format("%06d", new SecureRandom().nextInt(999999));
        long expiryTime = System.currentTimeMillis() + (10 * 60 * 1000);

        otpStore.put(email, new OtpData(otp, expiryTime));

        String subject = "Password Reset OTP - SWR System";

        String body = "<div style='font-family: Arial, sans-serif; line-height:1.6;'>"
                + "<p>Dear User,</p>"
                + "<p>We received a request to reset your password for your <b>SWR System</b> account.</p>"
                + "<p>Please use the One-Time Password (OTP) below to proceed:</p>"
                + "<div style='font-size:20px; font-weight:bold; letter-spacing:2px; margin:15px 0;'>"
                + otp
                + "</div>"
                + "<p>This OTP is valid for <b>10 minutes</b>. Please do not share this code with anyone.</p>"
                + "<p>If you did not request this, please ignore this email.</p>"
                + "<br/>"
                + "<p>Regards,<br/><b>SWR Support Team</b></p>"
                + "<hr/>"
                + "<p style='font-size:12px; color:gray;'>This is an automated email. Do not reply.</p>"
                + "</div>";

        emailSenderService.sendEmail(email, subject, body);

        return new ForgetApiResp(true, "OTP sent successfully");
    }

    @Override
    public ForgetApiResp verifyOtp(String email, String otp) {

        OtpData data = otpStore.get(email);

        if (data == null) {
            return new ForgetApiResp(false, "OTP not found. Please request again.");
        }

        if (System.currentTimeMillis() > data.expiryTime) {
            otpStore.remove(email);
            return new ForgetApiResp(false, "OTP expired. Please request again.");
        }

        if (!data.otp.equals(otp)) {
            return new ForgetApiResp(false, "Invalid OTP");
        }

        verifiedEmails.add(email);

        return new ForgetApiResp(true, "OTP verified successfully");
    }

    @Override
    public ForgetApiResp updatePassword(String email, String newPassword, String confirmPassword) {

        if (!verifiedEmails.contains(email)) {
            return new ForgetApiResp(false, "OTP not verified for this email");
        }

        if (!newPassword.equals(confirmPassword)) {
            return new ForgetApiResp(false, "Passwords do not match");
        }

        List<User> users = loginRepo.findByEmailId(email);

        if (users.isEmpty()) {
            return new ForgetApiResp(false, "Email ID not found");
        }

        if (users.size() > 1) {
            return new ForgetApiResp(false, "Multiple users found with this email. Contact admin.");
        }

        User user = users.get(0);

        try {
            String encryptedPassword = EncryptDecrypt.encrypt(newPassword);
            user.setPassword(encryptedPassword);
            user.setIsPasswordEncrypted("true");
        } catch (Exception e) {
            return new ForgetApiResp(false, "Error while encrypting password");
        }

        loginRepo.save(user);
        loginRepo.save(user);

     String subject = "Password Reset Successful - SWR System";

     String body = "<div style='font-family: Arial, sans-serif; line-height:1.6;'>"
             + "<p>Dear User,</p>"
             + "<p>This is to confirm that your password for your <b>SWR System</b> account has been successfully updated.</p>"
             + "<p>If you performed this action, no further steps are required.</p>"
             + "<p><b>If you did NOT perform this change</b>, please reset your password immediately and contact the support team.</p>"
             + "<br/>"
             + "<p>Regards,<br/><b>SWR Support Team</b></p>"
             + "<hr/>"
             + "<p style='font-size:12px; color:gray;'>This is an automated security notification.</p>"
             + "</div>";

     emailSenderService.sendEmail(email, subject, body);

        otpStore.remove(email);
        verifiedEmails.remove(email);

        return new ForgetApiResp(true, "Password updated successfully");
    }
    
    @Override
    public ForgetApiResp changePassword(String email, String oldPassword,
                                        String newPassword, String confirmPassword) {

        if (email == null || oldPassword == null || newPassword == null || confirmPassword == null
                || email.isBlank() || oldPassword.isBlank() || newPassword.isBlank()) {
            return new ForgetApiResp(false, "All fields are required");
        }
        if (!newPassword.equals(confirmPassword)) {
            return new ForgetApiResp(false, "New password and confirm password do not match");
        }
        if (newPassword.length() < 6) {
            return new ForgetApiResp(false, "New password must be at least 6 characters");
        }
        if (oldPassword.equals(newPassword)) {
            return new ForgetApiResp(false, "New password must be different from old password");
        }

        List<User> users = loginRepo.findByEmailId(email);

        if (users.isEmpty()) {
            return new ForgetApiResp(false, "Email ID not found");
        }
        if (users.size() > 1) {
            return new ForgetApiResp(false, "Multiple users found with this email. Contact admin.");
        }

        User user = users.get(0);

        try {
            // Verify old password the same way login does
            String storedPassword = user.getPassword();
            boolean oldMatches;

            if ("true".equals(user.getIsPasswordEncrypted())) {
                oldMatches = EncryptDecrypt.decrypt(storedPassword).equals(oldPassword);
            } else {
                oldMatches = storedPassword.equals(oldPassword);
            }

            if (!oldMatches) {
                return new ForgetApiResp(false, "Old password is incorrect");
            }

            // Save new password the same way updatePassword does
            user.setPassword(EncryptDecrypt.encrypt(newPassword));
            user.setIsPasswordEncrypted("true");
            loginRepo.save(user);

        } catch (Exception e) {
            return new ForgetApiResp(false, "Error while changing password");
        }

        return new ForgetApiResp(true, "Password changed successfully");
    }
}
