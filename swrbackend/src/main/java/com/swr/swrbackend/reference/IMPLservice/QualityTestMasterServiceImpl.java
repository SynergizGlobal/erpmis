package com.swr.swrbackend.reference.IMPLservice;

import java.math.BigDecimal;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.Map;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.swr.swrbackend.reference.IMPLdao.QualityTestMasterRepository;
import com.swr.swrbackend.reference.Iservice.QualityTestMasterService;
import com.swr.swrbackend.reference.exception.QualityTestMasterDuplicateException;
import com.swr.swrbackend.reference.exception.QualityTestMasterValidationException;
import com.swr.swrbackend.reference.model.QualityTestMasterAddRequest;
import com.swr.swrbackend.reference.model.QualityTestMasterAddResult;
import com.swr.swrbackend.reference.model.QualityTestMasterRules;
import com.swr.swrbackend.reference.model.QualityTestMasterValues;

@Service
public class QualityTestMasterServiceImpl implements QualityTestMasterService {
    private final QualityTestMasterRepository repository;

    public QualityTestMasterServiceImpl(QualityTestMasterRepository repository) {
        this.repository = repository;
    }

    @Override
    @Transactional(transactionManager = "transactionManager", rollbackFor = Exception.class)
    public QualityTestMasterAddResult add(QualityTestMasterAddRequest request) {
        QualityTestMasterValues value = normalizeAndValidate(request);
        QualityTestMasterRepository.Material material = repository.findMaterial(value.materialCode())
                .orElseThrow(() -> new QualityTestMasterValidationException(
                        Map.of("materialCode", "Unknown material code: " + value.materialCode())));
        if (repository.activeExists(value.materialCode(), value.testName())) {
            throw new QualityTestMasterDuplicateException(value.testName(), material.name(), material.code());
        }
        Long id = repository.insert(value);
        return new QualityTestMasterAddResult(QualityTestMasterAddResult.Outcome.ADDED,
                id, material.code(), material.name(), value.materialGroup(), value.testName());
    }

    private static String text(String value) {
        return value == null || value.trim().isEmpty() ? null : value.trim();
    }

    private QualityTestMasterValues normalizeAndValidate(QualityTestMasterAddRequest request) {
        Map<String, String> strings = new LinkedHashMap<>();
        strings.put("materialCode", text(request.getMaterialCode()));
        strings.put("materialGroup", text(request.getMaterialGroup()));
        strings.put("testName", text(request.getTestName()));
        strings.put("testMethodStandard", text(request.getTestMethodStandard()));
        strings.put("acceptanceCriteria", text(request.getAcceptanceCriteria()));
        strings.put("frequencyBasis", text(request.getFrequencyBasis()));
        boolean weekly = "WEEKLY_TIME".equals(strings.get("frequencyBasis"));
        strings.put("frequencyUnit", weekly ? null : text(request.getFrequencyUnit()));
        strings.put("mandatoryAttachments", text(request.getMandatoryAttachments()));
        Map<String, String> errors = new LinkedHashMap<>();
        for (String field : new String[] { "materialCode", "testName", "frequencyBasis" }) {
            if (strings.get(field) == null)
                errors.put(field, "This field is required.");
        }
        strings.forEach((field, value) -> {
            if (value != null
                    && value.codePointCount(0, value.length()) > QualityTestMasterRules.TEXT_LIMITS.get(field)) {
                errors.put(field, "Maximum " + QualityTestMasterRules.TEXT_LIMITS.get(field) + " characters allowed.");
            }
        });
        String basis = strings.get("frequencyBasis");
        if (basis != null && Arrays.stream(QualityTestMasterRules.FrequencyBasis.values())
                .noneMatch(option -> option.name().equals(basis))) {
            errors.put("frequencyBasis", "Select a valid frequency basis.");
        }
        String unit = strings.get("frequencyUnit");
        if (unit != null && !QualityTestMasterRules.UNITS.contains(unit)) {
            errors.put("frequencyUnit", "Select a valid frequency unit.");
        }
        BigDecimal quantity = weekly ? null : request.getFrequencyQuantity();
        if (quantity != null && (quantity.signum() <= 0 || Math.max(0, quantity.stripTrailingZeros().scale()) > 3
                || quantity.compareTo(QualityTestMasterRules.MAX_QUANTITY) > 0)) {
            errors.put("frequencyQuantity",
                    "Enter a positive quantity up to 99999999999.999 with at most 3 decimal places.");
        }
        Integer days = null;
        if (weekly && request.getPeriodDays() != null) {
            try {
                days = request.getPeriodDays().intValueExact();
            } catch (ArithmeticException failure) {
                errors.put("periodDays", "Enter a whole number between -2147483648 and 2147483647.");
            }
        }
        if (request.getActive() == null)
            errors.put("active", "Active must be a boolean.");
        if (!errors.isEmpty())
            throw new QualityTestMasterValidationException(errors);
        return new QualityTestMasterValues(strings.get("materialCode"), strings.get("materialGroup"),
                strings.get("testName"), strings.get("testMethodStandard"), strings.get("acceptanceCriteria"),
                basis, quantity, unit, days, strings.get("mandatoryAttachments"), request.getActive());
    }
}
