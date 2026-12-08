package com.er.erbackend.extract_pdf;

import com.er.erbackend.DTO.AgreementHeader;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Best-effort parser for the Agreement Details block (page 1, above the schedule table).
 * The block is laid out in several columns and OCR mixes them, so every field uses its own tolerant pattern.
 * Values that cannot be read stay null and the user fills them in the preview.
 */
public final class HeaderParser {
    private HeaderParser() {}

    private static String find(String text, String regex, int group) {
        Matcher m = Pattern.compile(regex, Pattern.CASE_INSENSITIVE | Pattern.DOTALL).matcher(text);
        return m.find() ? m.group(group).strip() : null;
    }

    public static AgreementHeader parse(String text) {
        AgreementHeader h = new AgreementHeader();
        if (text == null || text.isBlank()) return h;

        String tender = find(text, "Tender\\s*Number\\s*:\\s*(\\S+)(?:[ \\t]+Tender)?\\s*\\n?\\s*(\\d{4})?", 1);
        if (tender != null && tender.endsWith("-")) {
            String year = find(text, "Tender\\s*Number\\s*:\\s*\\S+[^\\n]*\\n\\s*(\\d{4})\\b", 1);
            if (year != null) tender += year;
        }
        h.tenderNumber = tender == null ? null : tender.replace(']', '1').replace('|', '1');
        h.loaNumber = find(text, "LOA\\s*Number\\s*:\\s*[(\\[]?(\\d{8,})", 1);
        h.loaDate = find(text, "LOA\\s*Date\\s*:\\s*(\\d{1,2}/\\d{1,2}/\\d{4})", 1);
        h.loaAmount = Num.dec(find(text, "LOA\\s*Amount[^0-9\\n]{0,15}(\\d{6,})", 1));
        h.pgAmount = Num.dec(find(text, "(?:PG|FG|rc|pc|pg)\\s*Amount\\D{0,12}?(\\d{6,})", 1));
        h.tenderAmount = Num.dec(find(text, "(\\d{7,})\\s*Rebate", 1));
        h.rebate = Num.dec(find(text, "Rebate\\s*:?\\s*([0-9]+(?:\\.[0-9]+)?)", 1));
        h.contractorCode = find(text, "Contractor.s\\s+(\\d{3,})", 1);

        String name1 = find(text, "Contractor.s\\s+([A-Z][A-Z .&-]+?)\\s+Contractor.s", 1);
        String name2 = find(text, "Name\\s*:\\s*([A-Z][A-Z .&-]+?)\\s+Code", 1);
        if (name1 != null) h.contractorName = name2 != null ? name1 + " " + name2 : name1;

        String style = find(text, "Bidding\\s*Style\\s*:\\s*(.+?)\\s+Bidding\\s*Unit", 1);
        if (style != null) {
            String more = find(text, "Bidding\\s*Unit[^\\n]*\\n\\s*([A-Za-z ]{3,30})\\s*\\n", 1);
            h.biddingStyle = (more != null && !more.toLowerCase().contains("amount")) ? style + " " + more : style;
        }
        return h;
    }
}
