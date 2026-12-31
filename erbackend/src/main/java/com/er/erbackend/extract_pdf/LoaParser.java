
package com.er.erbackend.extract_pdf;

import com.er.erbackend.DTO.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public final class LoaParser {

    private static final Pattern SCH_CODE =
            Pattern.compile("(?i)^\\s*sch[.,]?\\s*code.*?desc[.,]?\\s*:?\\s*(.*)$");

    private static final Pattern CHAPTER =
            Pattern.compile("(?i)^\\s*chapter\\s*name\\s*:?\\s*(.*)$");

    // FIX: Description can appear anywhere in the band,
    // including after OCR prefixes such as Q2 | or O1 |.
    private static final Pattern DESC =
            Pattern.compile("(?is)\\bdesc(?:ription)?\\b\\s*[:;.]?\\s*(.*)$");

    public LoaExtraction parse(List<Band> bands, String headerText) {

        LoaExtraction out = new LoaExtraction();
        out.header = HeaderParser.parse(headerText);

        LoaSchedule sch = null;
        String chapter = null;
        LoaItem pending = null;
        int serial = 0;

        for (Band b : bands) {

            int n = b.cells().size();
            String text = b.text();

            if (text == null || text.isBlank()) continue;

            // Repeated table header on each page
            if (n >= 9 && b.cellText(1).toLowerCase().contains("item"))
                continue;

            Matcher m;

            // SCHEDULE CODE
            if ((m = SCH_CODE.matcher(text)).matches()) {

                sch = new LoaSchedule();
                sch.index = out.schedules.size() + 1;
                sch.codeDesc = m.group(1).strip();

                out.schedules.add(sch);

                chapter = null;
                serial = 0;
                pending = null;

                continue;
            }

            // SCHEDULE TYPE
            if (sch != null &&
                    (isTypeLabel(b.cellText(0)) ||
                    (sch.type == null && sch.advtValue == null && n >= 4 && n < 9))) {

                parseScheduleType(b, sch, out);
                continue;
            }

            // CHAPTER
            if ((m = CHAPTER.matcher(text)).matches()) {

                chapter = m.group(1).strip();
                continue;
            }

            // DESCRIPTION
            // FIX: Do not require Description to be at the beginning.
            // Supports:
            // Q2 | Description: ...
            // O1 | Description: ...
            // 03 | Description: ...
            if (pending != null && DESC.matcher(text).find()) {

                String desc = extractDescription(text);

                appendDescription(pending, desc);

                continue;
            }

            // ITEM ROW
            if (n >= 9) {

                if (sch == null) {
                    out.messages.add(
                            "Item row before any schedule on page " + b.page()
                    );
                    continue;
                }

                LoaItem it = parseItem(
                        b,
                        sch,
                        chapter,
                        ++serial,
                        out
                );

                out.items.add(it);
                pending = it;

                continue;
            }

            // FOOTER / TOTALS
            parseFooter(text, out);
        }

        LoaValidator.validate(out);

        return out;
    }

    /**
     * Extracts description text even when OCR adds
     * prefixes before the Description keyword.
     */
    private static String extractDescription(String text) {

        if (text == null || text.isBlank())
            return null;

        Matcher m = DESC.matcher(text);

        if (m.find()) {

            String description = m.group(1);

            if (description == null || description.isBlank())
                return null;

            return cleanDescription(description);
        }

        return null;
    }

    /**
     * Cleans OCR separators without changing actual description text.
     */
    private static String cleanDescription(String description) {

        if (description == null)
            return null;

        String cleaned = description
                .replaceAll("\\s*\\|\\s*", " ")
                .replaceAll("[\\r\\n]+", " ")
                .replaceAll("\\s+", " ")
                .replaceAll("^[\\s:;,.\\-]+", "")
                .replaceAll("[\\s|]+$", "")
                .trim();

        return cleaned.isEmpty() ? null : cleaned;
    }

    /**
     * Appends descriptions safely.
     * Avoids duplicate text if the same description is detected twice.
     */
    private static void appendDescription(LoaItem item, String description) {

        if (item == null || description == null || description.isBlank())
            return;

        if (item.itemDescription == null || item.itemDescription.isBlank()) {

            item.itemDescription = description;

        } else {

            String existing = item.itemDescription.trim();

            if (existing.equalsIgnoreCase(description.trim()))
                return;

            if (!existing.toLowerCase().contains(description.toLowerCase())) {

                item.itemDescription = existing + " " + description;
            }
        }
    }

    private static boolean isTypeLabel(String s) {

        return s != null &&
                s.toLowerCase()
                        .replace(" ", "")
                        .matches("^sch[.,]?t\\w{0,3}pe.*");
    }

    private void parseScheduleType(
            Band b,
            LoaSchedule sch,
            LoaExtraction out) {

        String c0 = b.cellText(0);

        Matcher t = Pattern.compile(
                "(?i)t\\w{0,3}pe\\s*[:;.]?\\s*(\\w+)"
        ).matcher(c0);

        if (t.find())
            sch.type = t.group(1).toUpperCase();

        Matcher d = Pattern.compile(
                "(?i)dir\\.?\\s*[:;]?\\s*(.*)$"
        ).matcher(b.cellText(1));

        if (d.find())
            sch.sorDirectory = d.group(1).strip();

        int dirIdx = -1;

        for (int i = 2; i < b.cells().size(); i++) {

            String s = b.cellText(i).toLowerCase();

            if (s.contains("below") ||
                    s.contains("belo") ||
                    s.contains("above")) {

                dirIdx = i;
                break;
            }
        }

        if (dirIdx >= 2 && dirIdx + 2 < b.cells().size()) {

            sch.bidDirection =
                    b.cellText(dirIdx).toLowerCase().contains("abo")
                            ? "Above"
                            : "Below";

            sch.advtValue = Num.dec(b.cellText(dirIdx - 2));
            sch.bidRatePercent = Num.dec(b.cellText(dirIdx - 1));
            sch.bidAmount = Num.dec(b.cellText(dirIdx + 1));
            sch.schBidTotal = Num.dec(b.cellText(dirIdx + 2));

        } else {

            sch.advtValue = Num.dec(b.cellText(2));
        }

        if (sch.type == null && sch.sorDirectory != null) {

            sch.type = sch.sorDirectory.strip()
                    .equalsIgnoreCase("NA") ? "NS" : "SOR";
        }

        if (sch.advtValue != null &&
                sch.bidRatePercent != null &&
                sch.bidAmount != null) {

            BigDecimal expected = discounted(
                    sch.advtValue,
                    sch.bidRatePercent,
                    sch.bidDirection
            );

            if (!Num.close(
                    expected,
                    sch.bidAmount,
                    BigDecimal.valueOf(2),
                    0.00001)) {

                String digits = b.cellText(dirIdx - 1)
                        .replaceAll("[^0-9]", "");

                if (digits.length() > 0) {

                    for (int dp = 0;
                         dp <= Math.min(3, digits.length() - 1);
                         dp++) {

                        BigDecimal p = new BigDecimal(digits)
                                .movePointLeft(dp);

                        if (Num.close(
                                discounted(sch.advtValue, p, sch.bidDirection),
                                sch.bidAmount,
                                BigDecimal.valueOf(2),
                                0.00001)) {

                            sch.bidRatePercent = p;
                            break;
                        }
                    }
                }
            }
        }
    }

    static BigDecimal discounted(
            BigDecimal v,
            BigDecimal pct,
            String dir) {

        BigDecimal f = pct.movePointLeft(2);

        BigDecimal factor = "Above".equals(dir)
                ? BigDecimal.ONE.add(f)
                : BigDecimal.ONE.subtract(f);

        return v.multiply(factor);
    }

    private LoaItem parseItem(
            Band b,
            LoaSchedule sch,
            String chapter,
            int serial,
            LoaExtraction out) {

        LoaItem it = new LoaItem();

        it.scheduleIndex = sch.index;
        it.serialNo = serial;
        it.sourcePage = b.page();

        it.scheduleCodeDesc = sch.codeDesc;
        it.scheduleType = sch.type;
        it.boqType = sch.type;
        it.sorDirectory = sch.sorDirectory;
        it.chapterName = chapter;

        it.itemType = b.cellText(1).isEmpty()
                ? null : b.cellText(1);

        it.itemCode = b.cellText(2).isEmpty()
                ? null : b.cellText(2);

        it.qtyUnit = b.cellText(4).isEmpty()
                ? null : b.cellText(4);

        it.itemQty = Num.dec(b.cellText(3));
        it.unitRate = Num.dec(b.cellText(5));
        it.basicValue = Num.dec(b.cellText(6));
        it.advtValue = Num.dec(b.cellText(8));

        Object[] pd = Num.pctDirection(b.cellText(7));

        if (pd != null) {

            it.esclPercent = (BigDecimal) pd[0];
            it.rateType = (String) pd[1];

        } else {

            it.warn(
                    "Escalation / par-below text unreadable: "
                            + b.cellText(7)
            );
        }

        // INLINE DESCRIPTION
        // Supports Description text present inside the item row itself.
        String rowText = b.text();

        if (rowText != null &&
                rowText.toLowerCase().contains("description")) {

            String inline = extractDescription(rowText);

            appendDescription(it, inline);
        }

        // REPAIR QUANTITY / RATE
        if (it.itemQty != null &&
                it.unitRate != null &&
                it.basicValue != null &&
                !Num.close(
                        it.itemQty.multiply(it.unitRate),
                        it.basicValue,
                        BigDecimal.ONE,
                        0.0005)) {

            BigDecimal q = Num.repairQty(
                    b.cellText(3),
                    it.unitRate,
                    it.basicValue
            );

            BigDecimal r = q == null
                    ? Num.repairRate(
                            b.cellText(5),
                            it.itemQty,
                            it.basicValue
                    )
                    : null;

            if (q != null)
                it.itemQty = q;

            else if (r != null)
                it.unitRate = r;
        }

        derive(it);

        // SCHEDULE BID DETAILS
        it.bidRate = sch.bidRatePercent;
        it.aboveBelow = sch.bidDirection;

        // ACCEPTED RATE
        if (it.unitRate != null) {

            BigDecimal rate = it.unitRate;

            if (it.esclPercent != null &&
                    it.rateType != null &&
                    !"At Par".equals(it.rateType)) {

                rate = discounted(
                        rate,
                        it.esclPercent,
                        it.rateType
                );
            }

            if (sch.bidRatePercent != null) {

                rate = discounted(
                        rate,
                        sch.bidRatePercent,
                        sch.bidDirection
                );
            }

            it.acceptedRate = rate.setScale(
                    2,
                    RoundingMode.HALF_UP
            );
        }

        return it;
    }

    private void derive(LoaItem it) {

        boolean lump = it.itemType != null &&
                it.itemType.toLowerCase().startsWith("lump");

        BigDecimal one = BigDecimal.ONE;

        if (!lump) {

            if (it.itemQty == null &&
                    it.unitRate != null &&
                    it.basicValue != null &&
                    it.unitRate.signum() > 0) {

                BigDecimal q = it.basicValue.divide(
                        it.unitRate,
                        2,
                        RoundingMode.HALF_UP
                );

                if (Num.close(
                        q.multiply(it.unitRate),
                        it.basicValue,
                        one,
                        0.0005)) {

                    it.itemQty = q;

                    it.warn(
                            "qty was unreadable, derived from basic value / unit rate"
                    );
                }

            } else if (it.unitRate == null &&
                    it.itemQty != null &&
                    it.basicValue != null &&
                    it.itemQty.signum() > 0) {

                BigDecimal r = it.basicValue.divide(
                        it.itemQty,
                        2,
                        RoundingMode.HALF_UP
                );

                if (Num.close(
                        it.itemQty.multiply(r),
                        it.basicValue,
                        one,
                        0.0005)) {

                    it.unitRate = r;

                    it.warn(
                            "unit rate was unreadable, derived from basic value / qty"
                    );
                }

            } else if (it.basicValue == null &&
                    it.itemQty != null &&
                    it.unitRate != null) {

                it.basicValue = it.itemQty.multiply(it.unitRate)
                        .setScale(0, RoundingMode.HALF_UP);

                it.warn(
                        "basic value was unreadable, derived from qty x unit rate"
                );
            }
        }

        if (it.basicValue != null &&
                it.rateType != null &&
                it.esclPercent != null) {

            BigDecimal expected =
                    "At Par".equals(it.rateType)
                            ? it.basicValue
                            : discounted(
                                    it.basicValue,
                                    it.esclPercent,
                                    it.rateType
                            );

            expected = expected.setScale(
                    0,
                    RoundingMode.HALF_UP
            );

            if (it.advtValue == null ||
                    !Num.close(
                            expected,
                            it.advtValue,
                            BigDecimal.valueOf(2),
                            0.00002)) {

                String was = it.advtValue == null
                        ? "unreadable"
                        : "read as " + it.advtValue.toPlainString();

                it.advtValue = expected;

                it.warn(
                        "advt. value was " + was
                                + ", derived from the basic value"
                );
            }
        }
    }

    private void parseFooter(String text, LoaExtraction out) {

        Matcher m = Pattern.compile(
                "(?i)advt\\.?\\s*total\\D*([\\d,]+\\.\\d+)"
        ).matcher(text);

        if (m.find())
            out.header.advtTotal = Num.dec(m.group(1));

        m = Pattern.compile(
                "(?i)bid\\s*total\\D*([\\d,]+\\.\\d+)"
        ).matcher(text);

        if (m.find())
            out.header.schBidTotal = Num.dec(m.group(1));
    }
}
