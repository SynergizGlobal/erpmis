package com.swr.swrbackend.reference.Iservice;


import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.swr.swrbackend.reference.IMPLdao.FormationActivityRepository;
import com.swr.swrbackend.reference.model.FormationActivity;

import java.util.List;

@Service
public class FormationActivityService {

    @Autowired
    private FormationActivityRepository formationActivityRepository;

    public FormationActivity addFormationActivity(FormationActivity activity) {
        if (activity.getActivityName() == null || activity.getActivityName().trim().isEmpty()) {
            throw new IllegalArgumentException("Activity name is required");
        }
        if (formationActivityRepository.existsByName(activity.getActivityName())) {
            throw new IllegalArgumentException("Activity already exists");
        }
        Long newId = formationActivityRepository.save(activity);
        activity.setId(newId);
        return activity;
    }

    public List<FormationActivity> getAllFormationActivities() {
        return formationActivityRepository.findAll();
    }

    public FormationActivity getFormationActivity(Long id) {
        FormationActivity activity = formationActivityRepository.findById(id);
        if (activity == null) {
            throw new RuntimeException("Formation activity not found");
        }
        return activity;
    }

    public FormationActivity updateFormationActivity(FormationActivity activity) {
        if (activity.getActivityName() == null || activity.getActivityName().trim().isEmpty()) {
            throw new IllegalArgumentException("Activity name is required");
        }
        FormationActivity existing = formationActivityRepository.findById(activity.getId());
        if (existing == null) {
            throw new RuntimeException("Formation activity not found");
        }
        if (formationActivityRepository.existsByNameExcludingId(activity.getActivityName(), activity.getId())) {
            throw new IllegalArgumentException("Activity already exists");
        }
        formationActivityRepository.update(activity);
        return activity;
    }

    public boolean deleteFormationActivity(Long id) {
        FormationActivity existing = formationActivityRepository.findById(id);
        if (existing == null) {
            throw new RuntimeException("Formation activity not found");
        }
        int rows = formationActivityRepository.deleteById(id);
        return rows > 0;
    }

    /**
     * Find-or-create: used when a user types a new activity name inline
     * (e.g. from the Structure detail form's creatable dropdown) instead of
     * managing it through the dedicated admin screen.
     */
    public FormationActivity findOrCreateByName(String activityName) {
        if (activityName == null || activityName.trim().isEmpty()) {
            throw new IllegalArgumentException("Activity name is required");
        }
        List<FormationActivity> all = formationActivityRepository.findAll();
        for (FormationActivity a : all) {
            if (a.getActivityName().equalsIgnoreCase(activityName.trim())) {
                return a;
            }
        }
        FormationActivity created = new FormationActivity();
        created.setActivityName(activityName.trim());
        Long newId = formationActivityRepository.save(created);
        created.setId(newId);
        return created;
    }
}