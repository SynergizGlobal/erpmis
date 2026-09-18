package com.swr.swrbackend.reference.model;

import java.io.IOException;
import java.math.BigDecimal;

import com.fasterxml.jackson.core.JsonParser;
import com.fasterxml.jackson.core.JsonToken;
import com.fasterxml.jackson.databind.DeserializationContext;
import com.fasterxml.jackson.databind.annotation.JsonDeserialize;
import com.fasterxml.jackson.databind.deser.std.StdDeserializer;

import lombok.Data;

@Data
public class QualityTestMasterAddRequest {
    @JsonDeserialize(using = StrictText.class)
    private String materialCode;
    @JsonDeserialize(using = StrictText.class)
    private String materialGroup;
    @JsonDeserialize(using = StrictText.class)
    private String testName;
    @JsonDeserialize(using = StrictText.class)
    private String testMethodStandard;
    @JsonDeserialize(using = StrictText.class)
    private String acceptanceCriteria;
    @JsonDeserialize(using = StrictText.class)
    private String frequencyBasis;
    @JsonDeserialize(using = StrictDecimal.class)
    private BigDecimal frequencyQuantity;
    @JsonDeserialize(using = StrictText.class)
    private String frequencyUnit;
    @JsonDeserialize(using = StrictDecimal.class)
    private BigDecimal periodDays;
    @JsonDeserialize(using = StrictText.class)
    private String mandatoryAttachments;
    @JsonDeserialize(using = StrictBoolean.class)
    private Boolean active = Boolean.TRUE;

    public static class StrictText extends StdDeserializer<String> {
        public StrictText() {
            super(String.class);
        }

        @Override
        public String deserialize(JsonParser parser, DeserializationContext context) throws IOException {
            if (parser.hasToken(JsonToken.VALUE_STRING))
                return parser.getText();
            return context.reportInputMismatch(String.class, "Expected a JSON string or null.");
        }
    }

    public static class StrictDecimal extends StdDeserializer<BigDecimal> {
        public StrictDecimal() {
            super(BigDecimal.class);
        }

        @Override
        public BigDecimal deserialize(JsonParser parser, DeserializationContext context) throws IOException {
            if (parser.hasToken(JsonToken.VALUE_NUMBER_INT) || parser.hasToken(JsonToken.VALUE_NUMBER_FLOAT)) {
                return parser.getDecimalValue();
            }
            return context.reportInputMismatch(BigDecimal.class, "Expected a JSON number or null.");
        }
    }

    public static class StrictBoolean extends StdDeserializer<Boolean> {
        public StrictBoolean() {
            super(Boolean.class);
        }

        @Override
        public Boolean deserialize(JsonParser parser, DeserializationContext context) throws IOException {
            if (parser.hasToken(JsonToken.VALUE_TRUE))
                return Boolean.TRUE;
            if (parser.hasToken(JsonToken.VALUE_FALSE))
                return Boolean.FALSE;
            return context.reportInputMismatch(Boolean.class, "Expected a JSON boolean.");
        }

        @Override
        public Boolean getNullValue(DeserializationContext context) {
            return null;
        }
    }
}
