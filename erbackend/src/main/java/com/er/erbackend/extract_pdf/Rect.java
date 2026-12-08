package com.er.erbackend.extract_pdf;

/** Pixel rectangle: x0,y0 inclusive, x1,y1 exclusive. */
public record Rect(int x0, int y0, int x1, int y1) {
    public int w() { return x1 - x0; }
    public int h() { return y1 - y0; }
}
