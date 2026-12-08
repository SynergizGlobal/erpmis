package com.er.erbackend.extract_pdf;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Small helpers for numbers read from OCR text. */
public final class Num {
    private Num() {}

    /** "1,234.50" -> 1234.50 ; returns null for blank or unparsable text. */
    public static BigDecimal dec(String s) {
        if (s == null) return null;
        String t = s.replace(",", "").replaceAll("[^0-9.]", "");
        if (t.isEmpty() || t.equals(".")) return null;
        int first = t.indexOf(46);
        if (first >= 0) t = t.substring(0, first + 1) + t.substring(first + 1).replace(".", "");
        try { return new BigDecimal(t); } catch (NumberFormatException e) { return null; }
    }

    /** "13 Below" -> {13, "Below"} ; "0 At Par" -> {0, "At Par"} ; tolerant to OCR noise ("13 Belo Ww"). */
    public static Object[] pctDirection(String s) {
        if (s == null) return null;
        String c = s.toLowerCase().replaceAll("\\s+", "");
        String dir;
        if (c.contains("par")) dir = "At Par";
        else if (c.contains("bel")) dir = "Below";
        else if (c.contains("abo")) dir = "Above";
        else return null;
        Matcher m = Pattern.compile("(\\d+(?:\\.\\d+)?)").matcher(c);
        BigDecimal pct = dir.equals("At Par") ? BigDecimal.ZERO : (m.find() ? new BigDecimal(m.group(1)) : null);
        if (pct == null) return null;
        return new Object[]{pct, dir};
    }

    public static boolean close(BigDecimal a, BigDecimal b, BigDecimal absTol, double relTol) {
        if (a == null || b == null) return false;
        BigDecimal diff = a.subtract(b).abs();
        BigDecimal rel = b.abs().multiply(BigDecimal.valueOf(relTol));
        return diff.compareTo(absTol.max(rel)) <= 0;
    }

    /**
     * OCR often loses the decimal point of a wrapped number ("10243" + ".86" -> "1024386").
     * Try every decimal position in the digits and return the value that makes qty*rate match basic.
     */
    public static BigDecimal repairQty(String digits, BigDecimal rate, BigDecimal basic) {
        if (digits == null || rate == null || basic == null) return null;
        String d = digits.replaceAll("[^0-9]", "");
        for (int dp = 0; dp <= Math.min(3, d.length() - 1); dp++) {
            BigDecimal q = new BigDecimal(d).movePointLeft(dp);
            if (close(q.multiply(rate), basic, BigDecimal.ONE, 0.0005)) return q;
        }
        return null;
    }

    public static BigDecimal repairRate(String digits, BigDecimal qty, BigDecimal basic) {
        if (digits == null || qty == null || basic == null) return null;
        String d = digits.replaceAll("[^0-9]", "");
        for (int dp = 0; dp <= Math.min(3, d.length() - 1); dp++) {
            BigDecimal r = new BigDecimal(d).movePointLeft(dp);
            if (close(qty.multiply(r), basic, BigDecimal.ONE, 0.0005)) return r;
        }
        return null;
    }

    public static BigDecimal scale2(BigDecimal v) { return v == null ? null : v.setScale(2, RoundingMode.HALF_UP); }
}
