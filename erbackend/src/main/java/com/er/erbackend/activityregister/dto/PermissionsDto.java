package com.er.erbackend.activityregister.dto;

public record PermissionsDto(boolean canView, boolean canEdit, boolean canDelete, boolean canClearActuals) {
}