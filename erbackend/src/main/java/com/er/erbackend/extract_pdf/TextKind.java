package com.er.erbackend.extract_pdf;

/** Tells the text source what is expected in a cell so OCR can be constrained. */
public enum TextKind {
    /** digits, '.', ',' only; wrapped fragments are joined without spaces (e.g. "4502." + "58"). */
    NUMBER,
    /** item code: like NUMBER, but a wrapped dotted code ("2.10.1" + "1") gets its lost dot back. */
    CODE,
    /** single word possibly wrapped by the narrow column ("Indi"+"vidu"+"al"); joined without spaces. */
    WORD,
    /** short free text; lines joined with a space. */
    LINE,
    /** several lines kept as separate lines (joined with newline); used for the agreement-details block. */
    RAW,
    /** long free text (descriptions); lines joined with a space. */
    BLOCK
}
