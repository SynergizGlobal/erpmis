package com.swr.swrbackend.reference.Iservice;


import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.swr.swrbackend.reference.IMPLdao.StationComponentRepository;
import com.swr.swrbackend.reference.model.StationComponent;

import java.util.List;

@Service
public class StationComponentService {

    @Autowired
    private StationComponentRepository stationComponentRepository;

    public StationComponent addStationComponent(StationComponent component) {
        if (component.getComponentName() == null || component.getComponentName().trim().isEmpty()) {
            throw new IllegalArgumentException("Component name is required");
        }
        if (stationComponentRepository.existsByName(component.getComponentName())) {
            throw new IllegalArgumentException("Component already exists");
        }
        Long newId = stationComponentRepository.save(component);
        component.setId(newId);
        return component;
    }

    public List<StationComponent> getAllStationComponents() {
        return stationComponentRepository.findAll();
    }

    public StationComponent getStationComponent(Long id) {
        StationComponent component = stationComponentRepository.findById(id);
        if (component == null) {
            throw new RuntimeException("Station component not found");
        }
        return component;
    }

    public StationComponent updateStationComponent(StationComponent component) {
        if (component.getComponentName() == null || component.getComponentName().trim().isEmpty()) {
            throw new IllegalArgumentException("Component name is required");
        }
        StationComponent existing = stationComponentRepository.findById(component.getId());
        if (existing == null) {
            throw new RuntimeException("Station component not found");
        }
        if (stationComponentRepository.existsByNameExcludingId(component.getComponentName(), component.getId())) {
            throw new IllegalArgumentException("Component already exists");
        }
        stationComponentRepository.update(component);
        return component;
    }

    public boolean deleteStationComponent(Long id) {
        StationComponent existing = stationComponentRepository.findById(id);
        if (existing == null) {
            throw new RuntimeException("Station component not found");
        }
        int rows = stationComponentRepository.deleteById(id);
        return rows > 0;
    }

    /**
     * Find-or-create: used when a user types a new component name inline
     * from the Structure detail form's creatable dropdown.
     */
    public StationComponent findOrCreateByName(String componentName) {
        if (componentName == null || componentName.trim().isEmpty()) {
            throw new IllegalArgumentException("Component name is required");
        }
        List<StationComponent> all = stationComponentRepository.findAll();
        for (StationComponent c : all) {
            if (c.getComponentName().equalsIgnoreCase(componentName.trim())) {
                return c;
            }
        }
        StationComponent created = new StationComponent();
        created.setComponentName(componentName.trim());
        Long newId = stationComponentRepository.save(created);
        created.setId(newId);
        return created;
    }
}