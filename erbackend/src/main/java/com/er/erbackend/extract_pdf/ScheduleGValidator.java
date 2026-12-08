package com.er.erbackend.extract_pdf;

import com.er.erbackend.DTO.ScheduleGRow;
import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

/**
 * Cross-checks on Schedule G weights. Weights are fractions (88.350 % = 0.8835).
 *  1. the payment-stage weights of one item category / sub-category add up to 100 %;
 *  2. the item weights of one department add up to the department weight.
 * Failures flag the affected rows (WARNING); nothing is rejected.
 */
public final class ScheduleGValidator {
    private ScheduleGValidator() {}

    private static final BigDecimal TOL_STAGE = new BigDecimal("0.0006");   // 0.06 %: percentages are printed with 2 decimals
    private static final BigDecimal TOL_DEPT = new BigDecimal("0.0003");

    public static List<String> validate(List<ScheduleGRow> rows) {
        List<String> messages = new java.util.ArrayList<>();

        // 1. stage weights per category/sub-category
        Map<String, List<ScheduleGRow>> byItem = new LinkedHashMap<>();
        for (ScheduleGRow r : rows) {
            if (r.deletedItem || "No".equalsIgnoreCase(r.itemCategoryApplicable)) continue;
            byItem.computeIfAbsent(key(r.department, r.itemCategory, r.itemSubCategory), k -> new java.util.ArrayList<>()).add(r);
        }
        for (var e : byItem.entrySet()) {
            List<ScheduleGRow> g = e.getValue();
            if (g.stream().anyMatch(r -> r.paymentStageWeight == null)) continue;
            BigDecimal sum = g.stream().map(r -> r.paymentStageWeight).reduce(BigDecimal.ZERO, BigDecimal::add);
            if (sum.subtract(BigDecimal.ONE).abs().compareTo(TOL_STAGE) > 0) {
                String m = "stage weights of '" + g.get(0).itemCategory + "' add up to " + pct(sum) + " instead of 100 %";
                g.forEach(r -> r.warn(m));
                messages.add(m);
            }
        }

        // 2. item weights per department
        Map<String, Map<String, BigDecimal>> perDept = new LinkedHashMap<>();
        Map<String, BigDecimal> deptWeight = new LinkedHashMap<>();
        for (ScheduleGRow r : rows) {
            if (r.department == null || r.itemWeight == null || r.deletedItem
                    || "No".equalsIgnoreCase(r.itemCategoryApplicable)) continue;
            if (r.deptWeight != null) deptWeight.putIfAbsent(r.department, r.deptWeight);
            perDept.computeIfAbsent(r.department, k -> new LinkedHashMap<>())
                    .putIfAbsent(key(null, r.itemCategory, r.itemSubCategory), r.itemWeight);
        }
        for (var e : perDept.entrySet()) {
            BigDecimal dw = deptWeight.get(e.getKey());
            if (dw == null) continue;
            BigDecimal sum = e.getValue().values().stream().reduce(BigDecimal.ZERO, BigDecimal::add);
            if (sum.subtract(dw).abs().compareTo(TOL_DEPT) > 0) {
                String m = "item weights of department '" + e.getKey() + "' add up to " + pct(sum)
                        + " but the department weight is " + pct(dw);
                rows.stream().filter(r -> e.getKey().equals(r.department)).forEach(r -> r.warn(m));
                messages.add(m);
            }
        }

        for (ScheduleGRow r : rows) {
            if (!r.deletedItem && r.paymentStage != null && r.paymentStageWeight == null)
                r.warn("payment stage weight missing");
        }
        return messages;
    }

    private static String key(String... parts) {
        StringBuilder sb = new StringBuilder();
        for (String p : parts) sb.append(Objects.toString(p, "")).append('|');
        return sb.toString();
    }

    private static String pct(BigDecimal fraction) {
        return fraction.movePointRight(2).setScale(3, java.math.RoundingMode.HALF_UP).toPlainString() + " %";
    }
}
