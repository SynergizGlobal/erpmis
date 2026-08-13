package com.swr.swrbackend.rdso.dto;

public record SendRdsoMailRequest(
        String recipient,
        String message) { }
