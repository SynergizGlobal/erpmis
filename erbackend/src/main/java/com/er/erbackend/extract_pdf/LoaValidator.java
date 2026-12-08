package com.er.erbackend.extract_pdf;

import com.er.erbackend.DTO.*;
import java.math.BigDecimal;
import java.util.List;

/**
 * Arithmetic cross-checks that catch OCR mistakes. Failures never block saving, they flag the row
 * (validation_status = WARNING) so the user checks it in the preview.
 */
public final class LoaValidator {
    private LoaValidator() {}

    public static void validate(LoaExtraction e) {
        for (LoaItem it : e.items) checkItem(it);

        for (LoaSchedule s : e.schedules) {
            List<LoaItem> items = e.items.stream().filter(i -> i.scheduleIndex == s.index).toList();
            BigDecimal sum = items.stream().map(i -> i.advtValue == null ? BigDecimal.ZERO : i.advtValue)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            if (s.advtValue == null || s.type == null) {
                s.validationMessage = "schedule type / advt. value could not be read";
                items.forEach(i -> i.warn("schedule header unreadable"));
            }
            BigDecimal tol = BigDecimal.valueOf(items.size() + 1L);
            if (s.advtValue != null && !Num.close(sum, s.advtValue, tol, 0)) {
                s.validationMessage = "items advt. total " + sum.toPlainString() + " differs from schedule advt. value "
                        + s.advtValue.toPlainString();
            }
            if (s.advtValue != null && s.bidRatePercent != null && s.bidAmount != null) {
                BigDecimal exp = LoaParser.discounted(s.advtValue, s.bidRatePercent, s.bidDirection);
                if (!Num.close(exp, s.bidAmount, BigDecimal.valueOf(2), 0.00001)) {
                    String m = "bid amount " + s.bidAmount.toPlainString() + " does not match advt. value less "
                            + s.bidRatePercent.toPlainString() + "%";
                    s.validationMessage = s.validationMessage == null ? m : s.validationMessage + "; " + m;
                }
            }
            if (s.validationMessage != null) e.messages.add("Schedule " + s.index + " (" + s.codeDesc + "): " + s.validationMessage);
        }

        BigDecimal total = e.schedules.stream().map(s -> s.schBidTotal == null ? BigDecimal.ZERO : s.schBidTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        if (e.header.schBidTotal != null
                && !Num.close(total, e.header.schBidTotal, BigDecimal.valueOf(e.schedules.size() + 1L), 0))
            e.messages.add("Sum of schedule bid totals " + total.toPlainString()
                    + " differs from document total " + e.header.schBidTotal.toPlainString());
        if (e.header.loaAmount != null && e.header.schBidTotal != null
                && !Num.close(e.header.loaAmount, e.header.schBidTotal, BigDecimal.ONE, 0))
            e.messages.add("LOA amount differs from the document bid total");
    }

    /** Re-runs the row checks after the user edited a row in the preview. */
    public static void recheck(LoaItem it) {
        it.validationStatus = "OK";
        it.validationMessage = null;
        checkItem(it);
    }

    static void checkItem(LoaItem it) {
        boolean lump = it.itemType != null && it.itemType.toLowerCase().startsWith("lump");
        if (!lump) {
            if (it.itemCode == null) it.warn("item code missing");
            if (it.itemQty == null || it.unitRate == null || it.basicValue == null) {
                it.warn("qty / unit rate / basic value missing");
            } else if (!Num.close(it.itemQty.multiply(it.unitRate), it.basicValue, BigDecimal.ONE, 0.0005)) {
                it.warn("qty x unit rate = " + Num.scale2(it.itemQty.multiply(it.unitRate)).toPlainString()
                        + " but basic value is " + it.basicValue.toPlainString());
            }
            if (it.qtyUnit == null) it.warn("qty unit missing");
        }
        if (it.basicValue != null && it.advtValue != null && it.esclPercent != null && it.rateType != null) {
            BigDecimal exp = "At Par".equals(it.rateType) ? it.basicValue
                    : LoaParser.discounted(it.basicValue, it.esclPercent, it.rateType);
            if (!Num.close(exp, it.advtValue, BigDecimal.valueOf(2), 0.00002))
                it.warn("advt. value " + it.advtValue.toPlainString() + " does not match basic value "
                        + it.rateType.toLowerCase() + " " + it.esclPercent.toPlainString() + "%");
        } else if (it.advtValue == null) it.warn("advt. value missing");
        if (it.itemDescription == null || it.itemDescription.isBlank()) it.warn("description missing");
    }
}
