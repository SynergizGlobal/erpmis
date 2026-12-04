package com.er.erbackend.service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.er.erbackend.entity.QualityTestApplicability;
import com.er.erbackend.entity.QualityTestMaster;
import com.er.erbackend.entity.TestObligation;
import com.er.erbackend.enums.ContractorStatus;
import com.er.erbackend.enums.EngineerStatus;
import com.er.erbackend.enums.FrequencyBasis;
import com.er.erbackend.enums.TestObligationSource;
import com.er.erbackend.repo.QualityTestApplicabilityRepository;
import com.er.erbackend.repo.QualityTestMasterValueRepository;
import com.er.erbackend.repo.TestObligationRepository;
import com.er.erbackend.rfi.entity.RFI;
import com.er.erbackend.rfi.repository.RfiP6ActivityRepository;

import lombok.RequiredArgsConstructor;


@Service
@RequiredArgsConstructor
public class TestGenerationEngineServiceImpl implements TestGenerationEngineService {

    private final QualityTestMasterValueRepository qualityTestMasterrepo;
    private final TestObligationRepository testObligationrepo;
    private final QualityTestApplicabilityRepository applicabilityRepo;
    private final QualityNotificationService notificationService;
    private final JdbcTemplate jdbcTemplate;
    private final RfiP6ActivityRepository RfiP6ActivityRepository;


    private BigDecimal resolveEffectiveFrequencyQuantity(QualityTestMaster master, String contractId) {
        return applicabilityRepo.findByContractIdAndQualityTestMasterIdAndActiveTrue(contractId, master.getId())
                .map(QualityTestApplicability::getFrequencyOverrideValue)
                .filter(v -> v != null)
                .orElse(master.getFrequencyQuantity());
    }

    private String resolveEffectiveFrequencyUnit(QualityTestMaster master, String contractId) {
        return applicabilityRepo.findByContractIdAndQualityTestMasterIdAndActiveTrue(contractId, master.getId())
                .map(QualityTestApplicability::getFrequencyOverrideUnit)
                .filter(u -> u != null && !u.isBlank())
                .orElse(master.getFrequencyUnit());
    }


    private String resolveContractorEmailForContract(String contractId) {
        if (contractId == null || contractId.isBlank()) return null;
        List<String> emails = jdbcTemplate.query(
                "SELECT u.email_id FROM contract c "
                        + "JOIN contractor co ON co.contractor_id = c.contractor_id_fk "
                        + "JOIN \"user\" u ON co.contractor_name = u.user_name "
                        + "WHERE c.contract_id = ?",
                (rs, rowNum) -> rs.getString("email_id"), contractId);
        return emails.isEmpty() ? null : emails.get(0);
    }

    private void notifyNewObligations(List<TestObligation> created) {
        for (TestObligation o : created) {
            NotificationContext context = NotificationContext.builder()
                    .testName(o.getTestName())
                    .materialName(o.getMaterialName())
                    .projectId(o.getProjectId())
                    .contractId(o.getContractId())
                    .batchLotNo(o.getBatchLotNo())
                    .build();
            notificationService.notifyNewTestObligation(
                    resolveContractorEmailForContract(o.getContractId()), o.getObligationCode(), context);
        }
    }


    private static final LocalDate PERIOD_EPOCH = LocalDate.of(2020, 1, 1);

    @Override
    @Transactional
    public List<TestObligation> generateForMaterialReceipt(
            String projectId, Long sectionId, String contractId,
            String materialCode, String materialName,
            String batchLotNo, BigDecimal cumulativeQuantityReceived,
            Long sourceReferenceId, String sourceKey) {

        List<TestObligation> created = new ArrayList<>();
        List<QualityTestMaster> masters = qualityTestMasterrepo.findByMaterialCodeAndActiveTrue(materialCode);

        for (QualityTestMaster master : masters) {
            switch (master.getFrequencyBasis()) {
                case QUANTITY_BASED -> created.addAll(generateQuantityBased(
                        master, projectId, sectionId, contractId, materialCode, materialName,
                        batchLotNo, cumulativeQuantityReceived, sourceReferenceId,
                        TestObligationSource.MATERIAL_RECEIPT));

                case PER_BATCH_LOT -> {
                    if (batchLotNo != null && !batchLotNo.isBlank()
                            && !testObligationrepo.existsByQualityTestMasterIdAndContractIdAndBatchLotNo(
                                    master.getId(), contractId, batchLotNo)) {
                        created.add(testObligationrepo.save(createObligation(master, projectId, sectionId, contractId,
                                materialCode, materialName, batchLotNo,
                                TestObligationSource.MATERIAL_RECEIPT, sourceReferenceId,
                                "Per Batch/Lot", batchLotNo, batchLotNo, null)));
                    }
                }

                case PER_SOURCE -> {
                    if (sourceKey != null && !sourceKey.isBlank()
                            && !testObligationrepo.existsByQualityTestMasterIdAndContractIdAndSourceKey(
                                    master.getId(), contractId, sourceKey)) {
                        created.add(testObligationrepo.save(createObligation(master, projectId, sectionId, contractId,
                                materialCode, materialName, batchLotNo,
                                TestObligationSource.PER_SOURCE, sourceReferenceId,
                                "Per Source", sourceKey, sourceKey, null)));
                    }
                }

                case WEEKLY_TIME -> created.addAll(generateWeeklyIfDue(
                        master, projectId, sectionId, contractId, materialCode, materialName,
                        sourceReferenceId, LocalDate.now()));


                default -> { /* not applicable to a Material Receipt event */ }
            }
        }

        notifyNewObligations(created);
        return created;
    }

    @Override
    @Transactional
    public List<TestObligation> generateForWorkProgress(
            String projectId, Long sectionId, String contractId,
            String activityOrMaterialGroup, BigDecimal cumulativeExecutedLengthOrArea,
            Long sourceReferenceId) {

        List<TestObligation> created = new ArrayList<>();
        List<QualityTestMaster> masters = qualityTestMasterrepo.findByMaterialGroupAndActiveTrue(activityOrMaterialGroup);

        for (QualityTestMaster master : masters) {
            // QUANTITY_BASED added alongside LENGTH_BASED/AREA_BASED: the client's
            // Earthwork rows (Grain Size, Liquid Limit, CBR, Proctor, Fines, CU, CC,
            // LAA, OMC&MDD — every "1 test/X Cum" row) are QUANTITY_BASED but are
            // matched here by materialGroup='EARTHWORK' (an Activity, not a real
            // Material Receipt), so they only ever have a chance to fire through
            // Work Progress. Without this branch they matched here but were then
            // silently dropped — no error, just zero obligations ever generated.
            // generateQuantityBased() already treats all three bases identically
            // (see its own comment), so this was never a math gap, only a filter one.
            if (master.getFrequencyBasis() == FrequencyBasis.LENGTH_BASED
                    || master.getFrequencyBasis() == FrequencyBasis.AREA_BASED
                    || master.getFrequencyBasis() == FrequencyBasis.QUANTITY_BASED) {
                created.addAll(generateQuantityBased(
                        master, projectId, sectionId, contractId, null, activityOrMaterialGroup,
                        null, cumulativeExecutedLengthOrArea, sourceReferenceId,
                        TestObligationSource.WORK_PROGRESS));
            }
        }
        notifyNewObligations(created);
        return created;
    }

    @Override
    @Transactional
    public List<TestObligation> generateForStructureEvent(
            String projectId, Long sectionId, String contractId,
            String structureOrMaterialGroup, String structureKey, Long sourceReferenceId) {

        List<TestObligation> created = new ArrayList<>();
        List<QualityTestMaster> masters = qualityTestMasterrepo.findByMaterialGroupAndActiveTrue(structureOrMaterialGroup);

        for (QualityTestMaster master : masters) {
            if (master.getFrequencyBasis() == FrequencyBasis.PER_STRUCTURE
                    && structureKey != null && !structureKey.isBlank()
                    && !testObligationrepo.existsByQualityTestMasterIdAndContractIdAndSourceKey(
                            master.getId(), contractId, structureKey)) {
                created.add(testObligationrepo.save(createObligation(master, projectId, sectionId, contractId,
                        null, structureOrMaterialGroup, null,
                        TestObligationSource.PER_STRUCTURE, sourceReferenceId,
                        "Per Structure", structureKey, structureKey, null)));
            }
        }
        notifyNewObligations(created);
        return created;
    }


    private static final String RFI_EARTHWORK_TEST_CODE = "EW-DFT"; // existing Test Master row: Field Dry Density Test (FDT)
    private static final String RFI_CONCRETE_TEST_CODE = "QTM-051";  // Cube Compressive Strength Test
    private static final int[] CUBE_STAGE_DAYS = {1, 7, 28};
    private static final int RFI_SYNC_LOOKBACK_DAYS = 60;

    private final com.er.erbackend.repo.TestObligationStageRepository stageRepo;

    private static String rfiKind(String text) {
        if (text == null) return null;
        String t = text.trim().toLowerCase();
        if (t.replace(" ", "").equals("earthwork")) return "EARTHWORK";   // also "earth work"
        if (t.startsWith("concret")) return "CONCRETE";
        return null;
    }
    
    
    private List<Long> parseActivityIds(String... values) {
        return java.util.Arrays.stream(values)
                .filter(v -> v != null && !v.isBlank())
                .flatMap(v -> java.util.Arrays.stream(v.split(",")))
                .map(String::trim)
                .filter(v -> !v.isBlank())
                .map(Long::valueOf)
                .distinct()
                .collect(Collectors.toList());
    }

    private List<Object[]> resolveRfiActivities(String... values) {
        List<Long> activityIds = parseActivityIds(values);

        if (activityIds.isEmpty()) {
            return new ArrayList<>();
        }

        return RfiP6ActivityRepository.findQualityTestActivityDetails(activityIds);
    }
    
    
    
    private String resolveRfiLocationDetails(RFI saved) {

        List<Object[]> activities = resolveRfiActivities(
                saved.getComponent(),
                saved.getElement()
        );

        List<String> details = new ArrayList<>();

        for (Object[] row : activities) {
            if (row[1] != null) {
                details.add(row[1].toString());
            }

            if (row[3] != null) {
                details.add(row[3].toString());
            }
        }

        return java.util.stream.Stream.concat(
                        java.util.stream.Stream.of(
                                saved.getStructureType(),
                                saved.getStructure(),
                                saved.getChainageFrom() != null
                                        ? saved.getChainageFrom()
                                                + (saved.getChainageTo() != null
                                                        ? " - " + saved.getChainageTo()
                                                        : "")
                                        : null,
                                saved.getLayer()
                        ),
                        details.stream()
                )
                .filter(v -> v != null && !v.isBlank())
                .distinct()
                .collect(Collectors.joining(" / "));
    }
    
    
    @Override
    @Transactional
    public List<TestObligation> generateForRfi(com.er.erbackend.DTO.RfiTestRequest rfi) {
        return generateRfiRecords(rfi, true);
    }
    
    


    private List<TestObligation> generateRfiRecords(
            com.er.erbackend.DTO.RfiTestRequest rfi, boolean notify) {

        List<TestObligation> created = new ArrayList<>();

        if (rfi == null || rfi.getRfiId() == null || rfi.getContractId() == null) {
            return created;
        }

        Set<String> kinds = new LinkedHashSet<>();
        List<String> locationParts = new ArrayList<>();
        List<String> activityNames = new ArrayList<>();

        // Existing activity-based classification
        if (rfi.getActivity() != null) {
            for (String part : rfi.getActivity().split(",")) {
                String k = rfiKind(part);
                if (k != null) {
                    kinds.add(k);
                }
            }
        }

        // Existing structure-type classification
        String structureKind = rfiKind(rfi.getStructureType());
        if (structureKind != null) {
            kinds.add(structureKind);
        }

        // Resolve selected Component and Element P6 activity IDs
        List<Object[]> selectedActivities = resolveRfiActivities(
                rfi.getComponent(),
                rfi.getElement()
        );

        // Resolve activity names, component details and test classifications
        for (Object[] row : selectedActivities) {

            // P6 activity name
            if (row[1] != null) {
                locationParts.add(row[1].toString());
                activityNames.add(row[1].toString());
            }

            // Component ID / description
            if (row[3] != null) {
                locationParts.add(row[3].toString());
            }

            // Component classification
            String component = row[2] != null ? row[2].toString() : null;

            if (component != null && !component.isBlank()) {
                String kind = rfiKind(component);

                if (kind != null) {
                    kinds.add(kind);
                }
            }
        }

        // Build final location details
        String locationDetails = java.util.stream.Stream.concat(
                        java.util.stream.Stream.of(rfi.getLocationDetails()),
                        locationParts.stream()
                )
                .filter(v -> v != null && !v.isBlank())
                .distinct()
                .collect(Collectors.joining(" / "));

        // Activity shown on the record: the resolved P6 activity name(s), not the raw ID
        String activityLabel = activityNames.stream()
                .filter(v -> v != null && !v.isBlank())
                .distinct()
                .collect(Collectors.joining(", "));

        // Prefer the RFI's own print format, built from rfi_data with names, e.g.
        // Earthwork / CH 34000 to CH 55800 / Earthwork Filling / CH 34000 to CH 35000 / 34010 / 34030 / Layer 25 / Formation - Embankment
        String[] rfiFormat = rfiCoverageAndActivity(rfi.getRfiId());
        if (rfiFormat[0] != null && !rfiFormat[0].isBlank()) {
            locationDetails = rfiFormat[0];
        }
        if (rfiFormat[1] != null && !rfiFormat[1].isBlank()) {
            activityLabel = rfiFormat[1];
        }

        // Generate quality test obligations
        for (String kind : kinds) {
            TestObligation t = "EARTHWORK".equals(kind)
                    ? createRfiRecord(
                            rfi,
                            RFI_EARTHWORK_TEST_CODE,
                            "Earthwork",
                            false,
                            locationDetails,
                            activityLabel
                    )
                    : createRfiRecord(
                            rfi,
                            RFI_CONCRETE_TEST_CODE,
                            "Concrete",
                            true,
                            locationDetails,
                            activityLabel
                    );

            if (t != null) {
                created.add(t);
            }
        }

        if (notify && !created.isEmpty()) {
            notifyNewObligations(created);
        }

        return created;
    }
    
    private TestObligation createRfiRecord(
            com.er.erbackend.DTO.RfiTestRequest rfi,
            String masterCode,
            String materialName,
            boolean cube,
            String locationDetails,
            String activityLabel) {

        QualityTestMaster master = qualityTestMasterrepo.findAll().stream()
                .filter(m -> masterCode.equals(m.getTestCode())
                        && Boolean.TRUE.equals(m.getActive()))
                .findFirst()
                .orElse(null);

        if (master == null) {
            throw new IllegalStateException(
                    "Quality Test Master " + masterCode
                            + " is missing or inactive - run add_rfi_quality_linkage.sql.");
        }

        if (testObligationrepo.existsByQualityTestMasterIdAndRfiId(
                master.getId(), rfi.getRfiId())) {
            return null; // already generated for this RFI
        }

        LocalDate rfiDate = rfi.getRfiDate() != null
                ? rfi.getRfiDate()
                : LocalDate.now();

        LocalDate requiredBy = cube
                ? rfiDate.plusDays(CUBE_STAGE_DAYS[CUBE_STAGE_DAYS.length - 1])
                : rfiDate;

        String reason = "RFI " + (rfi.getRfiNo() != null
                ? rfi.getRfiNo()
                : rfi.getRfiId());

        // project_id cannot be empty on a test record
        String projectId = rfi.getProjectId();

        if (projectId == null || projectId.isBlank()) {
            java.util.regex.Matcher pm = java.util.regex.Pattern
                    .compile("^[A-Za-z]+\\d+")
                    .matcher(rfi.getContractId());

            projectId = pm.find() ? pm.group() : rfi.getContractId();
        }

        TestObligation obligation = createObligation(
                master,
                projectId,
                rfi.getSectionId(),
                rfi.getContractId(),
                null,
                materialName,
                null,
                TestObligationSource.RFI,
                rfi.getRfiId(),
                reason,
                rfi.getRfiNo(),
                cap(locationDetails, 150),
                requiredBy
        );

        obligation.setRfiId(rfi.getRfiId());
        obligation.setRfiNo(rfi.getRfiNo());
        obligation.setRfiDate(rfiDate);

        // rfi.getActivity() holds the P6 activity ID (e.g. "3680"), so prefer the resolved name
        obligation.setRfiActivity(cap(
                activityLabel != null && !activityLabel.isBlank()
                        ? activityLabel
                        : rfi.getStructureType(),
                150
        ));

        obligation.setRfiLocationDetails(cap(locationDetails, 500));
        obligation.setRfiDescription(rfi.getDescription());
        obligation.setRfiEngineer("South Western Railway");

        String contractorCompany = null;

        try {
            List<String> names = jdbcTemplate.query(
                    "SELECT co.contractor_name FROM contract c "
                            + "JOIN contractor co ON co.contractor_id = c.contractor_id_fk "
                            + "WHERE c.contract_id = ?",
                    (rs, i) -> rs.getString("contractor_name"),
                    rfi.getContractId()
            );

            if (!names.isEmpty()) {
                contractorCompany = names.get(0);
            }
        } catch (Exception ignored) {
            // Fall back to the name passed in
        }

        obligation.setRfiContractor(cap(
                contractorCompany != null
                        ? contractorCompany
                        : rfi.getContractorName(),
                150
        ));

        TestObligation saved = testObligationrepo.save(obligation);

        if (cube) {
            for (int days : CUBE_STAGE_DAYS) {
                stageRepo.save(
                        com.er.erbackend.entity.TestObligationStage.builder()
                                .testObligationId(saved.getId())
                                .stageLabel(days + " Day")
                                .dayOffset(days)
                                .dueDate(rfiDate.plusDays(days))
                                .build()
                );
            }
        }

        return saved;
    }
    
    
    
    

//    private List<TestObligation> generateRfiRecords(com.er.erbackend.DTO.RfiTestRequest rfi, boolean notify) {
//        List<TestObligation> created = new ArrayList<>();
//        if (rfi == null || rfi.getRfiId() == null || rfi.getContractId() == null) {
//            return created;
//        }
//        java.util.Set<String> kinds = new java.util.LinkedHashSet<>();
//        if (rfi.getActivity() != null) {
//            for (String part : rfi.getActivity().split(",")) {
//                String k = rfiKind(part);
//                if (k != null) kinds.add(k);
//            }
//        }
//        String structureKind = rfiKind(rfi.getStructureType());
//        if (structureKind != null) kinds.add(structureKind);
//
//        for (String kind : kinds) {
//            TestObligation t = "EARTHWORK".equals(kind)
//                    ? createRfiRecord(rfi, RFI_EARTHWORK_TEST_CODE, "Earthwork", false)
//                    : createRfiRecord(rfi, RFI_CONCRETE_TEST_CODE, "Concrete", true);
//            if (t != null) created.add(t);
//        }
//        if (notify && !created.isEmpty()) {
//            notifyNewObligations(created);
//        }
//        return created;
//    }

 


    @Override
    public int generateForPendingRfis() {
        List<java.util.Map<String, Object>> rows = jdbcTemplate.queryForList(
                "SELECT r.id, r.rfi_id AS rfi_no, r.project_id, r.contract_id, r.structure_type, r.structure, "
                        + "r.component, r.element, r.activity, r.rfi_description, r.chainage_from, r.chainage_to, "
                        + "r.layer, r.date_of_submission, r.name_of_representative "
                        + "FROM rfi_data r "
                        + "WHERE COALESCE(r.is_deleted, FALSE) = FALSE "
                        + "AND r.status <> 'CANCELLED' "
                        + "AND r.contract_id IS NOT NULL "
                        + "AND (LOWER(TRIM(r.structure_type)) = 'earthwork' "
                        + "     OR LOWER(TRIM(r.structure_type)) LIKE 'concret%' "
                        + "     OR LOWER(r.activity) LIKE '%earthwork%' "
                        + "     OR LOWER(r.activity) LIKE 'concret%') "
                        + "AND r.date_of_submission >= CURRENT_DATE - " + RFI_SYNC_LOOKBACK_DAYS + " "
                        + "AND NOT EXISTS (SELECT 1 FROM test_obligation o WHERE o.rfi_id = r.id) "
                        + "ORDER BY r.id");
        int made = 0;
        for (java.util.Map<String, Object> r : rows) {
            try {
                // component / element are P6 activity IDs; their names are appended in
                // generateRfiRecords(), so keep them out of this string.
                String location = java.util.stream.Stream.of(r.get("structure_type"), r.get("structure"),
                                r.get("chainage_from") == null ? null
                                        : r.get("chainage_from") + (r.get("chainage_to") != null ? " - " + r.get("chainage_to") : ""),
                                r.get("layer"))
                        .filter(v -> v != null && !v.toString().isBlank())
                        .map(Object::toString)
                        .collect(java.util.stream.Collectors.joining(" / "));
                java.sql.Date sub = (java.sql.Date) r.get("date_of_submission");
                made += generateRfiRecords(com.er.erbackend.DTO.RfiTestRequest.builder()
                        .rfiId(((Number) r.get("id")).longValue())
                        .rfiNo((String) r.get("rfi_no"))
                        .rfiDate(sub != null ? sub.toLocalDate() : null)
                        .projectId((String) r.get("project_id"))
                        .contractId((String) r.get("contract_id"))
                        .activity((String) r.get("activity"))
                        .structureType((String) r.get("structure_type"))
                        .component(r.get("component") != null ? r.get("component").toString() : null)
                        .element(r.get("element") != null ? r.get("element").toString() : null)
                        .locationDetails(location)
                        .description((String) r.get("rfi_description"))
                        .contractorName((String) r.get("name_of_representative"))
                        .build(), false).size();   // no e-mails for catch-up records
            } catch (Exception ex) {
                System.err.println("RFI quality catch-up failed for RFI id " + r.get("id") + ": " + ex.getMessage());
            }
        }
        return made;
    }

    /**
     * Coverage line in the RFI's own format (Structure Type / Structure / Component /
     * Element / Chainage From / Chainage To / Layer / RFI Description), resolving every
     * ID to its name with the same joins RFIRepository uses for the RFI view.
     * Returns { coverage, activityName }; either may be null if the RFI isn't found.
     */
    static final String RFI_COVERAGE_SQL = """
            SELECT
              CONCAT_WS(' / ',
                NULLIF(BTRIM(r.structure_type::text), ''),
                NULLIF(BTRIM(s.structure::text), ''),
                NULLIF(comp.names, ''),
                NULLIF(elem.names, ''),
                NULLIF(BTRIM(r.chainage_from::text), ''),
                NULLIF(BTRIM(r.chainage_to::text), ''),
                NULLIF(BTRIM(r.layer::text), ''),
                NULLIF(descs.names, '')
              ) AS coverage,
              act.names AS activity
            FROM rfi_data r
            LEFT JOIN structure s ON r.structure_id = s.structure_id
            LEFT JOIN LATERAL (
              SELECT STRING_AGG(DISTINCT pa.component, ', ') AS names
              FROM p6_activities pa
              WHERE pa.p6_activity_id::text = ANY(string_to_array(REPLACE(COALESCE(r.component::text, ''), ' ', ''), ','))
            ) comp ON TRUE
            LEFT JOIN LATERAL (
              SELECT STRING_AGG(DISTINCT pa.component_id, ', ') AS names
              FROM p6_activities pa
              WHERE pa.p6_activity_id::text = ANY(string_to_array(REPLACE(COALESCE(r.element::text, ''), ' ', ''), ','))
            ) elem ON TRUE
            LEFT JOIN LATERAL (
              SELECT STRING_AGG(DISTINCT pa.p6_activity_name, ', ') AS names
              FROM p6_activities pa
              WHERE pa.p6_activity_id::text = ANY(string_to_array(REPLACE(COALESCE(r.activity::text, ''), ' ', ''), ','))
            ) act ON TRUE
            LEFT JOIN LATERAL (
              SELECT STRING_AGG(DISTINCT rd.rfi_description, ', ') AS names
              FROM rfi_description rd
              WHERE rd.id::text = ANY(string_to_array(REPLACE(COALESCE(r.rfi_description::text, ''), ' ', ''), ','))
            ) descs ON TRUE
            WHERE r.id = ?
            """;

    private String[] rfiCoverageAndActivity(Long rfiId) {
        try {
            List<String[]> rows = jdbcTemplate.query(RFI_COVERAGE_SQL,
                    (rs, i) -> new String[] { rs.getString("coverage"), rs.getString("activity") }, rfiId);
            return rows.isEmpty() ? new String[2] : rows.get(0);
        } catch (Exception ex) {
            // Never block test generation on the label; fall back to the older string.
            System.err.println("RFI coverage lookup failed for RFI id " + rfiId + ": " + ex.getMessage());
            return new String[2];
        }
    }

    private static String cap(String value, int max) {
        if (value == null) return null;
        String v = value.trim();
        return v.length() <= max ? v : v.substring(0, max);
    }

    @Override
    @Transactional
    public List<TestObligation> generateDueWeeklyObligations(LocalDate asOf) {

        return new ArrayList<>();
    }



    private List<TestObligation> generateQuantityBased(
            QualityTestMaster master, String projectId, Long sectionId, String contractId,
            String materialCode, String materialLabel, String batchLotNo,
            BigDecimal cumulativeTotal, Long sourceReferenceId, TestObligationSource source) {

        List<TestObligation> created = new ArrayList<>();
        BigDecimal effectiveFrequencyQuantity = resolveEffectiveFrequencyQuantity(master, contractId);
        if (cumulativeTotal == null || effectiveFrequencyQuantity == null
                || effectiveFrequencyQuantity.signum() <= 0) {
            return created;
        }


        if (sourceReferenceId != null
                && testObligationrepo.existsByQualityTestMasterIdAndSourceReferenceIdAndGeneratedFrom(
                        master.getId(), sourceReferenceId, source)) {
            return created;
        }

        BigDecimal alreadyCovered = testObligationrepo.sumCoveredQuantity(master.getId(), contractId);
        if (alreadyCovered == null) alreadyCovered = BigDecimal.ZERO;

        BigDecimal chunk = effectiveFrequencyQuantity;
        String unit = resolveEffectiveFrequencyUnit(master, contractId);
        unit = unit != null ? unit : "";

        while (alreadyCovered.compareTo(cumulativeTotal) < 0) {
            BigDecimal from = alreadyCovered;
            BigDecimal to = from.add(chunk).min(cumulativeTotal);

            String reason = "1 per " + chunk.stripTrailingZeros().toPlainString() + " " + unit;
            String coverage = from.stripTrailingZeros().toPlainString() + "\u2013"
                    + to.stripTrailingZeros().toPlainString() + " " + unit;

            TestObligation obligation = createObligation(master, projectId, sectionId, contractId,
                    materialCode, materialLabel, batchLotNo, source, sourceReferenceId,
                    reason, null, coverage, null);
            obligation.setQuantityFrom(from);
            obligation.setQuantityTo(to);
            created.add(testObligationrepo.save(obligation));

            alreadyCovered = to;
        }

        return created;
    }

    private List<TestObligation> generateWeeklyIfDue(
            QualityTestMaster master, String projectId, Long sectionId, String contractId,
            String materialCode, String materialLabel, Long sourceReferenceId, LocalDate asOf) {

        List<TestObligation> created = new ArrayList<>();
        Integer periodDays = master.getPeriodDays();
        if (periodDays == null || periodDays <= 0) {
            return created;
        }

        long daysSinceEpoch = ChronoUnit.DAYS.between(PERIOD_EPOCH, asOf);
        long periodIndex = daysSinceEpoch / periodDays;
        LocalDate periodStart = PERIOD_EPOCH.plusDays(periodIndex * periodDays);

        boolean alreadyDue = testObligationrepo.existsForCurrentPeriod(
                master.getId(), contractId, periodStart.atStartOfDay());

        if (!alreadyDue) {
            String periodLabel = periodDays + "-day period starting " + periodStart;
            TestObligation obligation = createObligation(master, projectId, sectionId, contractId,
                    materialCode, materialLabel, null, TestObligationSource.WEEKLY_SCHEDULE,
                    sourceReferenceId, periodLabel, null, periodLabel, null);
            created.add(testObligationrepo.save(obligation));
        }
        return created;
    }

    private TestObligation createObligation(
            QualityTestMaster master, String projectId, Long sectionId, String contractId,
            String materialCode, String materialName, String batchLotNo,
            TestObligationSource source, Long sourceReferenceId,
            String generationReason, String sourceKey, String obligationBasisCoverage,
            LocalDate requiredByDate) {

        return TestObligation.builder()
                .obligationCode("QT-" + LocalDate.now().getYear() + "-"
                        + UUID.randomUUID().toString().substring(0, 5).toUpperCase())
                .projectId(projectId)
                .sectionId(sectionId)
                .contractId(contractId)
                .materialCode(materialCode)
                .materialName(materialName)
                .qualityTestMasterId(master.getId())
                .testName(master.getTestName())
                .generatedFrom(source)
                .sourceReferenceId(sourceReferenceId)
                .sourceKey(sourceKey)
                .batchLotNo(batchLotNo)
                .generationReason(generationReason)
                .obligationBasisCoverage(obligationBasisCoverage)
                .requiredByDate(requiredByDate)
                .contractorStatus(ContractorStatus.PENDING)
                .engineerStatus(EngineerStatus.PENDING)
                .build();
    }
}