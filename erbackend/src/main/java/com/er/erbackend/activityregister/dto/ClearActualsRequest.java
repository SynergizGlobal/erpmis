package com.er.erbackend.activityregister.dto;

import java.util.List;

// Clear Actuals: clearType PARTIAL (keys = selected rows) or FULL (all rows, keys ignored)
public record ClearActualsRequest(String clearType, List<String> keys, String reason) {}
