package com.er.erbackend.DTO;

import java.util.ArrayList;
import java.util.List;

/** Everything parsed from one Accepted LOA PDF, before it is saved. */
public class LoaExtraction {
    public AgreementHeader header = new AgreementHeader();
    public List<LoaSchedule> schedules = new ArrayList<>();
    public List<LoaItem> items = new ArrayList<>();
    public List<String> messages = new ArrayList<>();
}
