package com.swr.swrbackend.rfi.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class RfiMenuAccessDto {

    private boolean showHome;
    private boolean showMaterialRfi;
    private boolean showWorkRfi;
    private boolean showQualitySafetyRfi;
    private boolean showInspection;
    private boolean showValidation;
    private boolean showRfiLog;
    private boolean showAssignExecutive;
    private boolean showReferenceForms;
}