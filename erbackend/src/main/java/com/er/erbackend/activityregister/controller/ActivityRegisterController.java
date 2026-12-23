package com.er.erbackend.activityregister.controller;

import java.util.List;
import java.util.Map;

import org.springframework.web.bind.annotation.*;

import com.er.erbackend.activityregister.dto.*;
import com.er.erbackend.activityregister.service.ActivityPermissionService;
import com.er.erbackend.activityregister.service.ActivityRegisterService;

import jakarta.servlet.http.HttpSession;

@RestController
@RequestMapping("/api/activity-register")
public class ActivityRegisterController {

    private final ActivityRegisterService service;
    private final ActivityPermissionService perm;

    public ActivityRegisterController(ActivityRegisterService service, ActivityPermissionService perm) {
        this.service = service;
        this.perm = perm;
    }

    // ================= Page 1: main page =================

    // { canView, canEdit, canDelete, canClearActuals } for the logged-in user
    @GetMapping("/permissions")
    public PermissionsDto permissions(HttpSession session) {
        return perm.permissions(perm.requireLogin(session));
    }

    // Projects / contracts the user may open (only their own contracts, except Construction HQ IT Admin)
    @GetMapping("/contracts")
    public List<ContractOptionDto> contracts(HttpSession session) {
        return service.contracts(perm.requireLogin(session));
    }

    // Table rows. structureType / structure are optional filters.
    @GetMapping("/activities")
    public List<ActivityRowDto> list(@RequestParam String contractId,
                                     @RequestParam(required = false) String structureType,
                                     @RequestParam(required = false) String structure,
                                     HttpSession session) {
        return service.list(contractId, structureType, structure, perm.requireLogin(session));
    }
    // ================= Page 2: View =================

    @GetMapping("/activities/{id}")
    public ActivityRowDto get(@PathVariable Integer id, HttpSession session) {
        return service.get(id, perm.requireLogin(session));
    }

    @GetMapping("/activities/{id}/rfis")
    public List<LinkedRfiDto> linkedRfis(@PathVariable Integer id, HttpSession session) {
        return service.linkedRfis(id, perm.requireLogin(session));
    }
    // ================= Page 3: See Revisions =================

    @GetMapping("/activities/{id}/revisions")
    public List<RevisionDto> revisions(@PathVariable Integer id, HttpSession session) {
        return service.revisions(id, perm.requireLogin(session));
    }

    // ================= Page 4: Edit =================

    @GetMapping("/units")
    public List<String> units(HttpSession session) {
        perm.requireLogin(session);
        return service.units();
    }

    @PutMapping("/activities/{id}")
    public ActivityRowDto edit(@PathVariable Integer id, @RequestBody EditActivityRequest req, HttpSession session) {
        return service.edit(id, req, perm.requireLogin(session));
    }

    // ================= Page 5: Delete =================

    // POST (not DELETE) because the request carries a body (the reason)
    @PostMapping("/activities/{id}/delete")
    public Map<String, String> delete(@PathVariable Integer id, @RequestBody DeleteActivityRequest req,
                                      HttpSession session) {
        service.delete(id, req, perm.requireLogin(session));
        return Map.of("message", "Activity deleted successfully");
    }

    // ================= Page 6: Clear Actuals =================

    // Rows of the popup: this activity's quantity per RFI
    @GetMapping("/activities/{id}/clearable-rfis")
    public List<ClearableRfiDto> clearableRfis(@PathVariable Integer id, HttpSession session) {
        return service.clearableRfis(id, perm.requireLogin(session));
    }

    // Body { clearType: "PARTIAL" | "FULL", keys: [...], reason }
    @PostMapping("/activities/{id}/clear-actuals")
    public Map<String, String> clearActuals(@PathVariable Integer id, @RequestBody ClearActualsRequest req,
                                            HttpSession session) {
        return Map.of("message", service.clearActuals(id, req, perm.requireLogin(session)));
    }
}
