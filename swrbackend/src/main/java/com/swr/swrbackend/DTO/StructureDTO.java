package com.swr.swrbackend.DTO;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class StructureDTO {

   private String structure_id_fk;   
   private String structure_name;   
   
   public String structure;
   public String cls;
   public String type;
   public double fromM;
   public double toM;
   public double structPct = 0.0;
   /** element name -> highest progress % seen for it (0..1) */
   public Map<String, Double> elements = new LinkedHashMap<>();
   /** one row per (element, component, pct) progress reading */
//   public List<PartRow> parts = new ArrayList<>();
   public int spans;
   public int piers;
   public int supports;
   public int cells;
   public Double spanLen; // nullable
   public Double cellW;   // nullable
   public Double cellH;   // nullable
   public String details; 
}