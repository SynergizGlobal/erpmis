package com.er.erbackend.service;

import com.er.erbackend.DTO.QualityTestSummaryReportDTO;
import com.er.erbackend.DTO.QualityTestSummaryReportDTO.Counts;
import com.er.erbackend.DTO.QualityTestSummaryReportDTO.Row;
import com.er.erbackend.DTO.QualityTestSummaryReportDTO.Section;
import com.er.erbackend.entity.QualityTestMaster;
import com.er.erbackend.enums.FrequencyBasis;
import com.er.erbackend.repo.QualityTestMasterValueRepository;
import com.er.erbackend.repo.TestObligationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;

/**
 * Builds the "Summary of Quality Control Tests" report.
 *
 * Every active Quality Test Master is listed (so tests with no activity show
 * as "-" exactly like the client's format), grouped into sections by material.
 *
 * Counting rules (per contract, by the test date the Contractor entered):
 *   Performed = result submitted by the Contractor
 *   Passed    = Engineer approved
 *   Failed    = Engineer raised an NCR
 * "Previous" = test date before the From date; "Current" = From..To;
 * "Cumulative" = previous + current.
 */
@Service
@RequiredArgsConstructor
public class QualityTestSummaryReportService {

    private final QualityTestMasterValueRepository masterRepository;
    private final TestObligationRepository obligationRepository;
    private final JdbcTemplate jdbcTemplate;

    @Transactional(readOnly = true)
    public QualityTestSummaryReportDTO build(String contractId, LocalDate from, LocalDate to,
                                             String projectName, String contractShortName,
                                             String contractorName) {
        if (contractId == null || contractId.isBlank()) {
            throw new IllegalArgumentException("Contract is required.");
        }
        if (from == null || to == null || to.isBefore(from)) {
            throw new IllegalArgumentException("A valid period (From - To) is required.");
        }

        // masterId -> counts
        Map<Long, long[]> countsByMaster = new HashMap<>();
        for (Object[] r : obligationRepository.summarizeByMaster(contractId, from, to)) {
            long[] v = new long[6];
            for (int i = 0; i < 6; i++) {
                v[i] = r[i + 1] == null ? 0 : ((Number) r[i + 1]).longValue();
            }
            countsByMaster.put(((Number) r[0]).longValue(), v);
        }

        // material_code -> [material_name, uom] straight from the Material Master
        Map<String, String[]> materialByCode = new HashMap<>();
        jdbcTemplate.query("select material_code, material_name, uom from material_master", rs -> {
            materialByCode.put(rs.getString("material_code"),
                    new String[]{rs.getString("material_name"), rs.getString("uom")});
        });

        List<QualityTestMaster> masters = new ArrayList<>(masterRepository.findAll());
        masters.removeIf(m -> !Boolean.TRUE.equals(m.getActive()));

        // Never drop results: a test that has submitted results but is inactive
        // (or otherwise not in the active list) is still shown in the report.
        Set<Long> missingIds = new HashSet<>(countsByMaster.keySet());
        masters.forEach(m -> missingIds.remove(m.getId()));
        if (!missingIds.isEmpty()) {
            masters.addAll(masterRepository.findAllById(missingIds));
        }
        // Test Master order (by id), so the report lists exactly what the Test Master holds.
        masters.sort(Comparator.comparing(QualityTestMaster::getId));

        // Sections keep the order in which each material first appears.
        Map<String, List<QualityTestMaster>> grouped = new LinkedHashMap<>();
        for (QualityTestMaster m : masters) {
            grouped.computeIfAbsent(sectionTitle(m, materialByCode), k -> new ArrayList<>()).add(m);
        }

        List<Section> sections = new ArrayList<>();
        int sr = 1;
        for (Map.Entry<String, List<QualityTestMaster>> entry : grouped.entrySet()) {
            List<Row> rows = new ArrayList<>();
            char label = 'a';
            for (QualityTestMaster m : entry.getValue()) {
                long[] v = countsByMaster.getOrDefault(m.getId(), new long[6]);
                Counts prev = new Counts(v[0], v[1], v[2]);
                Counts cur = new Counts(v[3], v[4], v[5]);
                Counts cum = new Counts(v[0] + v[3], v[1] + v[4], v[2] + v[5]);
                rows.add(Row.builder()
                        .label(String.valueOf(label++))
                        .testName(m.getTestName())
                        .unit(unitOf(m, materialByCode))
                        .frequency(frequencyText(m))
                        .previous(prev).current(cur).cumulative(cum)
                        .build());
            }
            sections.add(Section.builder().srNo(String.valueOf(sr++)).title(entry.getKey()).rows(rows).build());
        }

        // Contractor Name: use the typed value if given, else the contract's own contractor.
        String resolvedContractor = contractorName;
        if (resolvedContractor == null || resolvedContractor.isBlank()) {
            List<String> names = jdbcTemplate.query(
                    "SELECT co.contractor_name FROM contract c "
                            + "JOIN contractor co ON co.contractor_id = c.contractor_id_fk "
                            + "WHERE c.contract_id = ?",
                    (rs, i) -> rs.getString("contractor_name"), contractId);
            resolvedContractor = names.isEmpty() ? null : names.get(0);
        }

        return QualityTestSummaryReportDTO.builder()
                .projectName(projectName)
                .contractShortName(contractShortName)
                .contractorName(resolvedContractor)
                .periodFrom(from)
                .periodTo(to)
                .sections(sections)
                .build();
    }

    /** Material Description = the Material Master name for the test's material; activity/structure
     *  tests (no material code) use their group (e.g. Earthwork, Pile). */
    private String sectionTitle(QualityTestMaster m, Map<String, String[]> materialByCode) {
        if (m.getMaterialCode() != null && !m.getMaterialCode().isBlank()) {
            String[] mat = materialByCode.get(m.getMaterialCode());
            if (mat != null && mat[0] != null && !mat[0].isBlank()) return mat[0];
            return m.getMaterialCode();
        }
        if (m.getMaterialGroup() != null && !m.getMaterialGroup().isBlank()) {
            String g = m.getMaterialGroup().trim();
            // Some rows store a material code in the group column (e.g. IM-SWR-004): use its name.
            String[] mat = materialByCode.get(g);
            if (mat != null && mat[0] != null && !mat[0].isBlank()) return mat[0];
            // Otherwise tidy ALL_CAPS / snake_case groups (EARTHWORK, PLINTH_FILLING); keep mixed case as typed.
            if (g.equals(g.toUpperCase()) || g.contains("_")) {
                StringBuilder sb = new StringBuilder();
                for (String w : g.replace('_', ' ').toLowerCase().split("\\s+")) {
                    if (w.isEmpty()) continue;
                    if (sb.length() > 0) sb.append(' ');
                    sb.append(Character.toUpperCase(w.charAt(0))).append(w.substring(1));
                }
                return sb.toString();
            }
            return g;
        }
        return "Other";
    }

    /** Unit = the material's unit of measure from the Material Master, else the test's frequency unit. */
    private String unitOf(QualityTestMaster m, Map<String, String[]> materialByCode) {
        if (m.getMaterialCode() != null) {
            String[] mat = materialByCode.get(m.getMaterialCode());
            if (mat != null && mat[1] != null && !mat[1].isBlank()) return mat[1];
        }
        return m.getFrequencyUnit() == null || m.getFrequencyUnit().isBlank() ? "-" : m.getFrequencyUnit();
    }

    private String frequencyText(QualityTestMaster m) {
        FrequencyBasis basis = m.getFrequencyBasis();
        if (basis == null) return "-";
        String qty = m.getFrequencyQuantity() == null ? null
                : m.getFrequencyQuantity().stripTrailingZeros().toPlainString();
        String unit = m.getFrequencyUnit() == null ? "" : " " + m.getFrequencyUnit();
        return switch (basis) {
            case QUANTITY_BASED, LENGTH_BASED, AREA_BASED -> qty == null ? "-" : "1 Test/" + qty + unit;
            case WEEKLY_TIME -> weeklyText(m.getPeriodDays());
            case PER_BATCH_LOT -> "Per Batch / Lot";
            case PER_SOURCE -> "Once Per Source";
            case PER_STRUCTURE -> "Per Structure";
            case AS_REQUIRED -> "As Required";
        };
    }

    private String weeklyText(Integer days) {
        if (days == null) return "-";
        if (days == 7) return "1 Test/Week";
        if (days == 28 || days == 30) return "1 Test/Month";
        if (days == 84 || days == 90) return "Every 3 months";
        if (days == 365) return "Once a year";
        return "1 Test/" + days + " days";
    }
}