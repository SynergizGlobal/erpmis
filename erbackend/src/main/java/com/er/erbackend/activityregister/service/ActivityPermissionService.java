package com.er.erbackend.activityregister.service;

import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.er.erbackend.activityregister.dto.PermissionsDto;
import com.er.erbackend.activityregister.repository.ActivityRegisterDao;
import com.er.erbackend.entity.User;

import jakarta.servlet.http.HttpSession;

/**
 * Who can do what in Activity Register. Access depends on the user's
 * organisation (contractor.contractor_specilization_fk), not on the role:
 *  - Edit / Delete / Clear Actuals: Construction Site Office users, for their contracts;
 *    IT Admins of Construction HQ, for all contracts.
 *  - View / See Revisions only: Contractor companies ("Construction" and "Contractor"), PMS/PSSA/PMC and
 *    Construction HQ users, and railway officers of any other organisation - for their contracts.
 *  - Everyone else (for example RDSO Drawing Approval Agency, State/Central Govts.): no access.
 * Data Admin gets nothing from the role itself; the organisation decides.
 */
@Service
public class ActivityPermissionService {
	private static final String SITE_OFFICE = "Construction Site Office";
	private static final String HQ = "Construction HQ";
	private static final String IT_ADMIN = "IT Admin";
	private static final Set<String> CONTRACTOR_ORGS = Set.of("Construction", "Contractor");
	private static final Set<String> VIEW_ORGS = Set.of("PMS/PSSA/PMC", HQ);
	private static final Set<String> RAILWAY_OFFICER_TYPES =
			Set.of("HOD", "DyHOD", "CAO", "Management", "Officers ( Jr./Sr. Scale )");

	/**
	 * canView / canEdit: what the user may do. allContracts: every contract (HQ IT Admin).
	 * byCompany: contractor companies also see the contracts awarded to their organisation.
	 */
	public record Access(boolean canView, boolean canEdit, boolean allContracts, boolean byCompany) {
		static final Access NONE = new Access(false, false, false, false);
	}

	private final ActivityRegisterDao dao;

	public ActivityPermissionService(ActivityRegisterDao dao) {
		this.dao = dao;
	}

	public User requireLogin(HttpSession session) {
		Object user = session.getAttribute("user");
		if (!(user instanceof User u)) {
			throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Session expired. Please log in again.");
		}
		return u;
	}

	public Access access(User user) {
		String org = dao.organisationType(user.getUserId());
		String role = trim(user.getUserRoleNameFk());
		String type = trim(user.getUserTypeFk());

		if (IT_ADMIN.equals(role) && HQ.equals(org)) return new Access(true, true, true, false);
		if (SITE_OFFICE.equals(org)) return new Access(true, true, false, false);
		if (org != null && CONTRACTOR_ORGS.contains(org)) return new Access(true, false, false, true);
		if (org != null && VIEW_ORGS.contains(org)) return new Access(true, false, false, false);
		if (RAILWAY_OFFICER_TYPES.contains(type)) return new Access(true, false, false, false);
		return Access.NONE;
	}

	public PermissionsDto permissions(User user) {
		Access a = access(user);
		return new PermissionsDto(a.canView(), a.canEdit(), a.canEdit(), a.canEdit());
	}

	public Access requireView(User user) {
		Access a = access(user);
		if (!a.canView()) {
			throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not have access to Activity Register");
		}
		return a;
	}

	public Access requireEdit(User user) {
		Access a = access(user);
		if (!a.canEdit()) {
			throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not have permission to change activities");
		}
		return a;
	}

	public void requireContract(User user, Access a, String contractId) {
		if (a.allContracts()) return;
		if (contractId == null || !dao.isUserContract(user.getUserId(), contractId, a.byCompany())) {
			throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not have access to this contract");
		}
	}

	private static String trim(String s) {
		return s == null ? "" : s.trim();
	}
}
