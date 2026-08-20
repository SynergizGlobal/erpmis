package com.swr.swrbackend.rfi.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.swr.swrbackend.rfi.entity.RFI;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.io.StringWriter;
import java.io.PrintWriter;

@RestController
public class DiagnosticController {

    @Autowired
    private ObjectMapper objectMapper;

    @GetMapping("/diag/rfi-deserialize-check")
    public String checkRfiDeserialization() {
        try {
            RFI test = objectMapper.readValue("{}", RFI.class);
            return "SUCCESS: RFI deserialized fine. Jackson can handle this type.";
        } catch (Throwable t) {
            StringWriter sw = new StringWriter();
            t.printStackTrace(new PrintWriter(sw));
            return "FAILURE:\n" + sw.toString();
        }
    }
}