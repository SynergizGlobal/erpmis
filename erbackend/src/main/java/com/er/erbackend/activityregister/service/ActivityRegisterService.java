package com.er.erbackend.activityregister.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.er.erbackend.activityregister.dto.*;
import com.er.erbackend.activityregister.repository.ActivityRegisterDao;
import com.er.erbackend.entity.User;

@Service
public class ActivityRegisterService {
	private final ActivityRegisterDao dao;
	private final ActivityPermissionService perm;

	public ActivityRegisterService(ActivityRegisterDao dao, ActivityPermissionService perm) {
		this.dao = dao;
		this.perm = perm;
	}

	private static ResponseStatusException bad(String message) {
		return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
	}

	// ================= Access =================

	// Contracts the user may open (Project / Contract dropdowns)
	public List<ContractOptionDto> contracts(User user) {
		ActivityPermissionService.Access a = perm.requireView(user);
		return dao.contracts(a.allContracts(), user.getUserId(), a.byCompany());
	}

	// 404 if the activity does not exist (or is deleted), 403 if it belongs to a contract of someone else
	private void checkActivity(Integer id, User user, boolean forChange) {
		ActivityPermissionService.Access a = forChange ? perm.requireEdit(user) : perm.requireView(user);
		String contractId = dao.contractOfActivity(id).orElseThrow(
				() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Activity not found"));
		perm.requireContract(user, a, contractId);
	}

	public List<ActivityRowDto> list(String contractId, String structureType, String structure, User user) {
		if (contractId == null || contractId.isBlank()) {
			throw bad("Please select Project and Contract");
		}
		perm.requireContract(user, perm.requireView(user), contractId);
		return dao.list(contractId, structureType, structure);
	}
    // ================= Page 2: View =================

    public ActivityRowDto get(Integer id, User user) {
        checkActivity(id, user, false);
        return get(id);
    }

    private ActivityRowDto get(Integer id) {
        return dao.findById(id).orElseThrow(
                () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Activity not found"));
    }

    public List<LinkedRfiDto> linkedRfis(Integer id, User user) {
        checkActivity(id, user, false);
        return dao.linkedRfis(id);
    }
    // ================= Page 3: See Revisions =================

    public List<RevisionDto> revisions(Integer id, User user) {
        checkActivity(id, user, false);
        return dao.revisions(id);
    }

    // ================= Page 4: Edit =================

    public List<String> units() {
        return dao.units();
    }

    @Transactional(rollbackFor = Exception.class)
    public ActivityRowDto edit(Integer id, EditActivityRequest req, User user) {
        checkActivity(id, user, true); // edit right + own contract
        if (!dao.lockActivity(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Activity not found");
        }
        ActivityRowDto old = get(id);

        if (req.reason() == null || req.reason().isBlank()) throw bad("Change reason is required");
        if (req.unit() == null || req.unit().isBlank() || req.scope() == null
                || req.expectedStart() == null || req.expectedFinish() == null) {
            throw bad("Unit, Current Scope, Exp. Start and Exp. Finish are required");
        }
        if (req.scope().signum() <= 0) throw bad("Scope must be greater than zero");
        // Rule: Expected Finish cannot be earlier than Expected Start
        if (req.expectedFinish().isBefore(req.expectedStart())) {
            throw bad("Expected Finish cannot be earlier than Expected Start");
        }
        // Rule: Current Scope cannot be less than the completed quantity.
        // Checked only when Scope is changed, so old data with completed > scope can still have its dates/unit edited.
        boolean scopeChanged = old.scope() == null || req.scope().compareTo(old.scope()) != 0;
        if (scopeChanged && req.scope().compareTo(old.completed()) < 0) {
            throw bad("Scope cannot be less than completed quantity (" + text(old.completed()) + ")");
        }
        // Rule: unit change needs confirmation when actuals exist (quantities are not converted)
        boolean unitChanged = !req.unit().equals(old.unit() == null ? "" : old.unit());
        if (unitChanged && old.completed().signum() > 0 && !req.confirmUnitChange()) {
            throw bad("Please confirm the unit change");
        }

        List<ChangeDto> changes = new ArrayList<>();
        addChange(changes, "Unit", old.unit(), req.unit());
        addChange(changes, "Scope", old.scope(), req.scope());
        addChange(changes, "Exp. Start", old.expectedStart(), req.expectedStart());
        addChange(changes, "Exp. Finish", old.expectedFinish(), req.expectedFinish());
        if (changes.isEmpty()) throw bad("No changes made");

        // The revision is written here with the user's reason, so the trigger must not write a second one
        dao.markActivityRegisterChange();
        dao.updateActivity(id, req.unit(), req.scope(), req.expectedStart(), req.expectedFinish(), user.getUserId());
        // Rule: every change creates a new revision
        dao.addRevision(id, "EDIT", changes, req.reason().trim(), user.getUserId(), user.getUserName());
        return get(id);
    }

    // ================= Page 5: Delete (soft delete) =================

    @Transactional(rollbackFor = Exception.class)
    public void delete(Integer id, DeleteActivityRequest req, User user) {
        checkActivity(id, user, true); // edit right + own contract
        if (!dao.lockActivity(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Activity not found");
        }
        ActivityRowDto a = get(id); // 404 if already deleted

        if (req.reason() == null || req.reason().isBlank()) throw bad("Reason for deletion is required");
        // Rule: only when actual start is blank, completion is zero and no quantity is recorded
        if (a.actualStart() != null || a.completed().signum() != 0 || a.progressCount() > 0) {
            throw bad("This activity has actuals recorded and cannot be deleted. Clear the actuals first.");
        }
        // Safety: an RFI (any status) has already picked this activity in its measurements
        int rfis = dao.rfiCount(id);
        if (rfis > 0) {
            throw bad("This activity is used in " + rfis + " RFI(s), so it cannot be deleted.");
        }

        String reason = req.reason().trim();
        dao.markActivityRegisterChange();
        dao.softDelete(id, reason, user.getUserId());
        dao.addRevision(id, "DELETE", List.of(new ChangeDto("Status", "Active", "Deleted")),
                reason, user.getUserId(), user.getUserName());
    }

    // ================= Page 6: Clear Actuals =================

    // Rows of the Clear Actuals popup (only for users who may change the activity)
    public List<ClearableRfiDto> clearableRfis(Integer id, User user) {
        checkActivity(id, user, true);
        return dao.clearableRfis(id);
    }

    // PPT slide 5:
    //  - Partial clears only the selected RFIs; unselected RFIs stay valid and keep counting
    //  - Full clears all linked RFIs
    //  - reason is mandatory
    //  - original RFI data is kept; rejection reason / by / date are recorded on the RFI
    //  - actual quantity, completion % and actual start / finish are recalculated from the remaining RFIs
    //  - every clear is recorded in the activity's revisions
    // A shared RFI (used by other activities too) is only cleared for this activity and stays closed;
    // it becomes REJECTED when no activity has quantity left from it.
    @Transactional(rollbackFor = Exception.class)
    public String clearActuals(Integer id, ClearActualsRequest req, User user) {
        checkActivity(id, user, true); // edit right + own contract
        if (!dao.lockActivity(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Activity not found");
        }
        ActivityRowDto old = get(id);

        if (req.reason() == null || req.reason().isBlank()) throw bad("Reason for clearing actuals is required");
        String type = req.clearType() == null ? "" : req.clearType().trim().toUpperCase();
        if (!type.equals("PARTIAL") && !type.equals("FULL")) throw bad("Please select Clear Actuals Type");

        List<ClearableRfiDto> rows = dao.clearableRfis(id);
        if (rows.isEmpty() && old.completed().signum() == 0) throw bad("This activity has no actuals to clear");

        List<ClearableRfiDto> selected;
        if (type.equals("FULL")) {
            selected = rows;
        } else {
            Set<String> keys = req.keys() == null ? Set.of() : new HashSet<>(req.keys());
            if (keys.isEmpty()) throw bad("Please select at least one RFI to clear");
            selected = rows.stream().filter(r -> keys.contains(r.key())).toList();
            if (selected.size() != keys.size()) {
                throw bad("The linked RFIs have changed. Please close and open Clear Actuals again.");
            }
        }

        String reason = req.reason().trim();
        List<String> refs = selected.stream().filter(r -> !"MANUAL".equals(r.source())).map(ClearableRfiDto::key).toList();
        boolean manual = selected.stream().anyMatch(r -> "MANUAL".equals(r.source()));
        List<ClearableRfiDto> realRfis = selected.stream().filter(r -> "RFI".equals(r.source())).toList();
        dao.lockRfis(realRfis.stream().map(ClearableRfiDto::rfiId).sorted().toList());

        // The revision is written here with the user's reason, so the trigger must not write a second one
        dao.markActivityRegisterChange();
        if (!selected.isEmpty()) dao.clearProgress(id, refs, manual, type, reason, user.getUserId());
        dao.recalcCompleted(id, user.getUserId());

        // RFI -> Rejected when no activity has quantity left from it
        List<String> rejected = new ArrayList<>();
        List<String> keptForOthers = new ArrayList<>();
        for (ClearableRfiDto r : realRfis) {
            if (dao.progressLeftForRfi(r.rfiId()) == 0) {
                if (dao.rejectRfi(r.rfiId(), reason, user.getUserId()) == 1) rejected.add(r.rfiNumber());
            } else {
                keptForOthers.add(r.rfiNumber());
            }
        }

        ActivityRowDto now = get(id);
        List<ChangeDto> changes = new ArrayList<>();
        changes.add(new ChangeDto("Clear Actuals Type", "-",
                type.equals("FULL") ? "Full (All RFIs)" : "Partial (Selected RFIs)"));
        String unit = old.unit() == null ? "" : " " + old.unit();
        addChange(changes, "Actual Quantity", text(old.completed()) + unit, text(now.completed()) + unit);
        addChange(changes, "Completion %", percent(old.completed(), old.scope()), percent(now.completed(), now.scope()));
        addChange(changes, "Actual Start", old.actualStart(), now.actualStart());
        addChange(changes, "Actual Finish", old.actualFinish(), now.actualFinish());
        if (!selected.isEmpty()) {
            changes.add(new ChangeDto("Cleared RFI Records", "-", String.join(", ",
                    selected.stream().map(r -> label(r) + " (" + text(r.quantity()) + unit + ")").toList())));
        }
        if (!rejected.isEmpty()) changes.add(new ChangeDto("RFIs Rejected", "-", String.join(", ", rejected)));
        if (!keptForOthers.isEmpty()) {
            changes.add(new ChangeDto("RFIs kept (used by other activities)", "-", String.join(", ", keptForOthers)));
        }
        dao.addRevision(id, "CLEAR_ACTUALS", changes, reason, user.getUserId(), user.getUserName());

        return "Actuals cleared successfully"
                + (rejected.isEmpty() ? "" : ". " + rejected.size() + " RFI(s) rejected")
                + (keptForOthers.isEmpty() ? "" : ". " + keptForOthers.size() + " RFI(s) kept because other activities use them");
    }

    private static String label(ClearableRfiDto r) {
        return switch (r.source()) {
            case "MANUAL" -> "Manual entries";
            case "RFI_NOT_FOUND" -> "RFI " + r.rfiId() + " (not found)";
            default -> r.rfiNumber();
        };
    }

    private static String percent(BigDecimal completed, BigDecimal scope) {
        if (completed == null || scope == null || scope.signum() == 0) return "0.00 %";
        return completed.multiply(BigDecimal.valueOf(100)).divide(scope, 2, RoundingMode.HALF_UP).toPlainString() + " %";
    }

    private static void addChange(List<ChangeDto> list, String field, Object oldValue, Object newValue) {
        String o = text(oldValue), n = text(newValue);
        if (!o.equals(n)) list.add(new ChangeDto(field, o, n));
    }

    private static String text(Object v) {
        if (v == null) return "-";
        if (v instanceof BigDecimal b) return b.stripTrailingZeros().toPlainString();
        return v.toString();
    }
}
