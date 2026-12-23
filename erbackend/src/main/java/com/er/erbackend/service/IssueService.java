package com.er.erbackend.service;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import com.er.erbackend.DTO.Issue;
import com.er.erbackend.common.CommonConstants;
import com.er.erbackend.repo.IIssueRepo;

import org.springframework.transaction.annotation.Transactional;

@Service
public class IssueService implements IIssueService {

	@Autowired
	private IIssueRepo issueRepo;
	@Override
	public List<Issue> getIssuesCategoryList(Issue iObj) throws Exception {
		// TODO Auto-generated method stub
		return issueRepo.getIssuesCategoryList(iObj);
	}

	@Override
	public List<Issue> getIssuesPriorityList() throws Exception {
		// TODO Auto-generated method stub
		return issueRepo.getIssuesPriorityList();
	}

	@Override
	public List<Issue> getContractsListFilter(Issue obj) throws Exception {
		// TODO Auto-generated method stub
		return issueRepo.getContractsListFilter(obj);
	}

	@Override
	public List<Issue> getDepartmentsListFilter(Issue obj) throws Exception {
		// TODO Auto-generated method stub
		return issueRepo.getDepartmentsListFilter(obj);
	}

	@Override
	public List<Issue> getCategoryListFilter(Issue obj) throws Exception {
		// TODO Auto-generated method stub
		return issueRepo.getCategoryListFilter(obj);
	}

	@Override
	public List<Issue> getResponsiblePersonsListFilter(Issue obj) throws Exception {
		// TODO Auto-generated method stub
		return issueRepo.getResponsiblePersonsListFilter(obj);
	}

	@Override
	public List<Issue> getStatusListFilter(Issue obj) throws Exception {
		// TODO Auto-generated method stub
		return issueRepo.getStatusListFilter(obj);
	}

	@Override
	public List<Issue> getHODListFilterInIssue(Issue obj) throws Exception {
		// TODO Auto-generated method stub
		return issueRepo.getHODListFilterInIssue(obj);
	}

	@Override
	public List<Issue> getIssuesList(Issue obj) throws Exception {
		// TODO Auto-generated method stub
		return issueRepo.getIssuesList(obj);
	}

	@Override
	public List<Issue> getProjectsListForIssueForm(Issue obj) throws Exception {
		// TODO Auto-generated method stub
		return issueRepo.getProjectsListForIssueForm(obj);
	}

	@Override
	public List<Issue> getContractsListForIssueForm(Issue obj) throws Exception {
		// TODO Auto-generated method stub
		return issueRepo.getContractsListForIssueForm(obj);
	}

	@Override
	public List<Issue> getIssuesStatusList() throws Exception {
		// TODO Auto-generated method stub
		return issueRepo.getIssuesStatusList();
	}

	@Override
	public List<Issue> getIssueTitlesList(Issue obj) throws Exception {
		// TODO Auto-generated method stub
		return issueRepo.getIssueTitlesList(obj);
	}

	@Override
	public List<Issue> getDepartmentList() throws Exception {
		// TODO Auto-generated method stub
		return issueRepo.getDepartmentList();
	}

	@Override
	public List<Issue> getRailwayList() throws Exception {
		// TODO Auto-generated method stub
		return issueRepo.getRailwayList();
	}

	@Override
	public List<Issue> getReportedByList() throws Exception {
		// TODO Auto-generated method stub
		return issueRepo.getReportedByList();
	}

	@Override
	public List<Issue> getResponsiblePersonList(Issue object) throws Exception {
		// TODO Auto-generated method stub
		return issueRepo.getResponsiblePersonList(object);
	}

	@Override
	public List<Issue> getEscalatedToList() throws Exception {
		// TODO Auto-generated method stub
		return issueRepo.getEscalatedToList();
	}

	@Override
	public List<Issue> getOtherOrganizationsList() throws Exception {
		// TODO Auto-generated method stub
		return issueRepo.getOtherOrganizationsList();
	}

	@Override
	public List<Issue> getIssueFileTypes() throws Exception {
		// TODO Auto-generated method stub
		return issueRepo.getIssueFileTypes();
	}

	@Override
	public List<Issue> getStructures(Issue obj) throws Exception {
		// TODO Auto-generated method stub
		return issueRepo.getStructures(obj);
	}

	@Override
	public List<Issue> getComponents(Issue obj) throws Exception {
		// TODO Auto-generated method stub
		return issueRepo.getComponents(obj);
	}

	@Override
	public List<Issue> getStructureTypeListForIssue(Issue obj) throws Exception {
		return issueRepo.getStructureTypeListForIssue(obj);
	}

	@Override
	public List<Issue> getStructureListForIssue(Issue obj) throws Exception {
		// TODO Auto-generated method stub
		return issueRepo.getStructureListForIssue(obj);
	}

	@Override
	public List<Issue> getComponentListForIssue(Issue obj) throws Exception {
		// TODO Auto-generated method stub
		return issueRepo.getComponentListForIssue(obj);
	}

	@Override
	@Transactional(rollbackFor = Exception.class) // the repository throws checked exceptions; roll back the whole save on any failure
	public Boolean addIssue(Issue obj) throws Exception {
		// TODO Auto-generated method stub
		return issueRepo.addIssue(obj);
	}

	@Override
	public List<Issue> getActionTakens(Issue obj) throws Exception {
		// TODO Auto-generated method stub
		return issueRepo.getActionTakens(obj);
	}

	@Override
	public Issue getIssue(Issue obj) throws Exception {
		// TODO Auto-generated method stub
		return issueRepo.getIssue(obj);
	}

	@Override
	@Transactional(rollbackFor = Exception.class) // the repository throws checked exceptions; roll back the whole save on any failure
	public boolean updateIssue(Issue obj) throws Exception {
		// TODO Auto-generated method stub
		return issueRepo.updateIssue(obj);
	}

	@Override
	public boolean readIssueMessage(String message_id) throws Exception {
		return issueRepo.readIssueMessage(message_id);
	}

	@Override
    public boolean needsVerification(String userId) throws Exception {
        return issueRepo.needsVerification(userId);
    }

    @Override
    public List<String> getIssueVerifiers(String contractId, String creatorUserId) throws Exception {
        return issueRepo.getIssueVerifiers(contractId, creatorUserId);
    }

    @Override
    public boolean isIssueVerifier(String issueId, String userId) throws Exception {
        return issueRepo.isIssueVerifier(issueId, userId);
    }

    @Override
    @Transactional(rollbackFor = Exception.class) // status change and history row together
    public boolean verifyIssue(Issue obj) throws Exception {
        return issueRepo.verifyIssue(obj);
    }

    @Override
    public boolean isDyCeOffice(String issueId, String userId) throws Exception {
        return issueRepo.isDyCeOffice(issueId, userId);
    }

    @Override
    public boolean isSiteOfficeUser(String userId) throws Exception {
        return issueRepo.isSiteOfficeUser(userId);
    }

    @Override
    public List<Issue> getIssueHierarchyUsers(String contractId) throws Exception {
        return issueRepo.getIssueHierarchyUsers(contractId);
    }

    @Override
    public boolean isInIssueHierarchy(String contractId, String userId) throws Exception {
        return issueRepo.isInIssueHierarchy(contractId, userId);
    }

    private static boolean same(String a, String b) {
        return (a == null ? "" : a.trim()).equals(b == null ? "" : b.trim());
    }

    /** Rules of the new workflow for one update. saved = the issue as stored, obj = what the form sent. */
    @Override
    public String checkWorkflow(Issue saved, Issue obj, String userId) throws Exception {
        String oldStatus = saved.getStatus_fk();
        String newStatus = StringUtils.isEmpty(obj.getStatus_fk()) ? oldStatus : obj.getStatus_fk();
        boolean creator = same(userId, saved.getCreated_by_user_id_fk());
        String holder = CommonConstants.ISSUE_STATUS_ESCALATED.equals(oldStatus) ? saved.getEscalated_to()
                : saved.getResponsible_person();
        // The assignee must belong to the contract the issue will have after this save.
        String contractId = StringUtils.isEmpty(obj.getContract_id_fk()) ? saved.getContract_id_fk()
                : obj.getContract_id_fk();

        if (CommonConstants.ISSUE_STATUS_CLOSED.equals(oldStatus)) {
            return "This issue is closed. Only IT Admin can change it.";
        }
        if (CommonConstants.ISSUE_STATUS_RAISED.equals(newStatus)
                && !CommonConstants.ISSUE_STATUS_RAISED.equals(oldStatus)) {
            return "An issue cannot be moved back to Raised.";
        }

        // Assign: only the creator, to one of the contract's people.
        boolean assigneeChanged = !same(obj.getResponsible_person(), saved.getResponsible_person());
        boolean toAssigned = CommonConstants.ISSUE_STATUS_ASSIGNED.equals(newStatus)
                && !CommonConstants.ISSUE_STATUS_ASSIGNED.equals(oldStatus);
        if ((assigneeChanged || toAssigned) && !creator) {
            return "Only the person who raised this issue can assign it.";
        }
        if (CommonConstants.ISSUE_STATUS_ASSIGNED.equals(newStatus) && StringUtils.isEmpty(obj.getResponsible_person())) {
            return "Choose the person the issue is assigned to.";
        }
        if (assigneeChanged && !StringUtils.isEmpty(obj.getResponsible_person())
                && !issueRepo.isInIssueHierarchy(contractId, obj.getResponsible_person())) {
            return "The assignee must be one of this contract's people.";
        }

        // Escalate: only the current assignee, to one of the contract's people.
        boolean escalating = CommonConstants.ISSUE_STATUS_ESCALATED.equals(newStatus)
                && (!CommonConstants.ISSUE_STATUS_ESCALATED.equals(oldStatus)
                        || !same(obj.getEscalated_to(), saved.getEscalated_to()));
        if (escalating) {
            if (!same(userId, holder)) {
                return "Only the person the issue is assigned to can escalate it.";
            }
            if (StringUtils.isEmpty(obj.getEscalated_to())
                    || !issueRepo.isInIssueHierarchy(contractId, obj.getEscalated_to())) {
                return "Escalate the issue to one of this contract's people.";
            }
            if (same(obj.getEscalated_to(), userId)) {
                return "You cannot escalate an issue to yourself.";
            }
        }

        // Close: only the Dy. CE office of the contract.
        if (CommonConstants.ISSUE_STATUS_CLOSED.equals(newStatus)
                && !issueRepo.isDyCeOffice(saved.getIssue_id(), userId)) {
            return "Only the Dy. CE office of this contract can close the issue.";
        }
        return null;
    }

}
