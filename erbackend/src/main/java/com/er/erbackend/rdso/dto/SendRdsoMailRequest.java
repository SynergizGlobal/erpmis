package com.er.erbackend.rdso.dto;

public record SendRdsoMailRequest(
        String recipient,
        String message) { }
