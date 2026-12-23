package com.er.erbackend.repo;

import java.io.File;
import java.text.SimpleDateFormat;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.Date;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;

import org.apache.log4j.Logger;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.BeanPropertyRowMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.namedparam.BeanPropertySqlParameterSource;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import com.er.erbackend.DTO.FormHistory;
import com.er.erbackend.DTO.Issue;
import com.er.erbackend.DTO.Mail;
import com.er.erbackend.DTO.Messages;
import com.er.erbackend.common.CommonConstants;
import com.er.erbackend.common.CommonConstants2;
import com.er.erbackend.common.CommonMethods;
import com.er.erbackend.common.DateParser;
import com.er.erbackend.common.FileUploads;
import com.er.erbackend.service.EmailSenderService;

import jakarta.transaction.Transactional;

@Repository
public class IssueRepository implements IIssueRepo {

	public static Logger logger = Logger.getLogger(IssueRepository.class);

	@Autowired
	private JdbcTemplate jdbcTemplate;

	@Autowired
	IFormsHistoryDao formsHistoryDao;

	@Autowired
	EmailSenderService emailSender;

	// Multi-select filter values ("a,b,c", optionally "id - description") become "?,?,?" placeholders;
	// the values are added to filterValues and bound as parameters, never pasted into the SQL.
	private String inParams(String input, List<Object> filterValues) {
		String cleaned = input.replaceAll("\\s*-.*?(,|$)", "$1") // remove description
				.replaceAll(",+$", ""); // remove trailing commas
		String[] values = cleaned.split(",", -1);
		for (String v : values) {
			filterValues.add(v);
		}
		return String.join(",", java.util.Collections.nCopies(values.length, "?"));
	}

	@Override
	public List<Issue> getIssuesCategoryList(Issue obj) throws Exception {
		System.out.println("IssueRepository.getIssuesCategoryList()");
		List<Issue> objsList = null;
		try {
			String qry = "\r\n"
					+ "select distinct f.issue_category_fk as category, MIN(t.issues_related_to) AS issues_related_to from issue_contarct_category f\r\n"
					+ "\r\n" + "left join issue_category_title t on t.issue_category_fk=f.issue_category_fk  ";
			int arraSize = 0;
			if (!StringUtils.isEmpty(obj.getContract_type_fk())) {
				qry = qry + "where contract_category_fk = ? ";
				arraSize++;
			}
			qry = qry + "group by f.issue_category_fk order by f.issue_category_fk ";
			Object[] pValues = new Object[arraSize];
			int i = 0;
			if (!StringUtils.isEmpty(obj.getContract_type_fk())) {
				pValues[i++] = obj.getContract_type_fk();
			}
			objsList = jdbcTemplate.query(qry, pValues, new BeanPropertyRowMapper<Issue>(Issue.class));
		} catch (Exception e) {
			throw new Exception(e);
		}
		return objsList;
	}

	@Override
	public List<Issue> getIssuesPriorityList() throws Exception {
		System.out.println("IssueRepository.getIssuesPriorityList()");
		List<Issue> objsList = null;
		try {
			String qry = "select priority from issue_priority";
			objsList = jdbcTemplate.query(qry, new BeanPropertyRowMapper<Issue>(Issue.class));
		} catch (Exception e) {
			throw new Exception(e);
		}
		return objsList;
	}

	@Override
	public List<Issue> getContractsListFilter(Issue obj) throws Exception {
		System.out.println("IssueRepository.getContractsListFilter()");
		List<Issue> objsList = null;
		try {
			String qry = "SELECT contract_id_fk,c.contract_id,contract_name,contract_short_name " + "from issue i "
					+ "LEFT OUTER JOIN contract c ON i.contract_id_fk  = c.contract_id "
					+ "LEFT OUTER JOIN department d ON c.contract_department  = d.department "
					+ "left join \"user\" u on c.hod_user_id_fk = u.user_id "
					+ "where contract_id_fk is not null and contract_id_fk <> '' ";
			int arrSize = 0;
			List<Object> filterValues = new java.util.ArrayList<>();
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				qry = qry + " and project_id_fk = ?";
				arrSize++;
			}
			// if (!StringUtils.isEmpty(obj) &&
			// !StringUtils.isEmpty(obj.getContract_id_fk())) {
			// // qry = qry + " and contract_id_fk = ?";
			// // arrSize++;

			// String formatted = formatMultiSelectIds(obj.getContract_id_fk());
			// qry = qry + " and contract_id_fk IN (" + formatted + ")";
			// }
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getCategory_fk())) {
				// qry = qry + " and category_fk = ?";
				// arrSize++;

				String formatted = inParams(obj.getCategory_fk(), filterValues);
				qry += " and category_fk IN (" + formatted + ")";
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStatus_fk())) {
				// qry = qry + " and status_fk = ?";
				// arrSize++;

				String formatted = inParams(obj.getStatus_fk(), filterValues);
				qry += " and status_fk IN (" + formatted + ")";
			}

			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_fk())) {
				// qry = qry + " and c.department_fk = ?";
				// arrSize++;

				String formatted = inParams(obj.getDepartment_fk(), filterValues);
				qry += " and c.contract_department IN (" + formatted + ")";
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getHod())) {
				// qry = qry + " and u.designation = ?";
				// arrSize++;

				String formatted = inParams(obj.getHod(), filterValues);
				qry += " and u.user_id IN (" + formatted + ")";
			}

			if (!StringUtils.isEmpty(obj) && !CommonConstants.USER_TYPE_MANAGEMENT.equals(obj.getUser_type())
					&& !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
				qry = qry
						+ " and (i.responsible_person = ? or i.escalated_to = ? or c.hod_user_id_fk = ? or c.dy_hod_user_id_fk = ? or created_by_user_id_fk = ? "
						+ "or contract_id_fk in(select contract_id_fk from contract_executive where executive_user_id_fk = ?) "
						+ "or location in(select fob_id_fk from fob_contract_responsible_people where responsible_people_id_fk = ?))";
				arrSize++;
				arrSize++;
				arrSize++;
				arrSize++;
				arrSize++;
				arrSize++;
				arrSize++;
			}

			qry = qry + " GROUP BY contract_id_fk,c.contract_id,contract_name,contract_short_name";

			arrSize += filterValues.size();
			Object[] pValues = new Object[arrSize];

			int i = 0;
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				pValues[i++] = obj.getProject_id_fk();
			}
			for (Object v : filterValues) {
				pValues[i++] = v;
			}
			// if (!StringUtils.isEmpty(obj) &&
			// !StringUtils.isEmpty(obj.getContract_id_fk())) {
			// pValues[i++] = obj.getContract_id_fk();
			// }
			// if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getCategory_fk()))
			// {
			// pValues[i++] = obj.getCategory_fk();
			// }
			// if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStatus_fk())) {
			// pValues[i++] = obj.getStatus_fk();
			// }
			// if (!StringUtils.isEmpty(obj) &&
			// !StringUtils.isEmpty(obj.getDepartment_fk())) {
			// pValues[i++] = obj.getDepartment_fk();
			// }
			// if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getHod())) {
			// pValues[i++] = obj.getHod();
			// }
			if (!StringUtils.isEmpty(obj) && !CommonConstants.USER_TYPE_MANAGEMENT.equals(obj.getUser_type())
					&& !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
				pValues[i++] = obj.getUser_id();
				pValues[i++] = obj.getUser_id();
				pValues[i++] = obj.getUser_id();
				pValues[i++] = obj.getUser_id();
				pValues[i++] = obj.getUser_id();
				pValues[i++] = obj.getUser_id();
				pValues[i++] = obj.getUser_id();
			}

			objsList = jdbcTemplate.query(qry, pValues, new BeanPropertyRowMapper<Issue>(Issue.class));
		} catch (Exception e) {
			throw new Exception(e);
		}
		return objsList;

	}

	@Override
	public List<Issue> getDepartmentsListFilter(Issue obj) throws Exception {
		System.out.println("IssueRepository.getDepartmentsListFilter()");
		List<Issue> objsList = null;
		try {
			String qry = "SELECT c.contract_department as department_fk, department,department_name " + "from issue i "
					+ "LEFT JOIN contract c on i.contract_id_fk = c.contract_id "
					+ "LEFT OUTER JOIN department d ON c.contract_department  = d.department "
					+ "left join \"user\" u on c.hod_user_id_fk = u.user_id "
					+ "where c.contract_department is not null and c.contract_department <> '' ";
			int arrSize = 0;
			List<Object> filterValues = new java.util.ArrayList<>();
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				qry = qry + " and project_id_fk = ?";
				arrSize++;
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {
				// qry = qry + " and contract_id_fk = ?";
				// arrSize++;

				String formatted = inParams(obj.getContract_id_fk(), filterValues);
				qry = qry + " and contract_id_fk IN (" + formatted + ")";

			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getCategory_fk())) {
				// qry = qry + " and category_fk = ?";
				// arrSize++;

				String formatted = inParams(obj.getCategory_fk(), filterValues);
				qry += " and category_fk IN (" + formatted + ")";

			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStatus_fk())) {
				// qry = qry + " and status_fk = ?";
				// arrSize++;

				String formatted = inParams(obj.getStatus_fk(), filterValues);
				qry += " and status_fk IN (" + formatted + ")";

			}

			// if (!StringUtils.isEmpty(obj) &&
			// !StringUtils.isEmpty(obj.getDepartment_fk())) {
			// // qry = qry + " and c.department_fk = ?";
			// // arrSize++;

			// String formatted = formatMultiSelectIds(obj.getDepartment_fk());
			// qry += " and c.department_fk IN (" + formatted + ")";
			// }
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getHod())) {
				// qry = qry + " and u.user_id = ?";
				// arrSize++;

				String formatted = inParams(obj.getHod(), filterValues);
				qry += " and u.user_id IN (" + formatted + ")";

			}

			if (!StringUtils.isEmpty(obj) && !CommonConstants.USER_TYPE_MANAGEMENT.equals(obj.getUser_type())
					&& !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
				qry = qry
						+ " and (i.responsible_person = ? or i.escalated_to = ? or c.hod_user_id_fk = ? or c.dy_hod_user_id_fk = ? or created_by_user_id_fk = ? "
						+ "or contract_id_fk in(select contract_id_fk from contract_executive where executive_user_id_fk = ?) "
						+ "or location in(select fob_id_fk from fob_contract_responsible_people where responsible_people_id_fk = ?))";
				arrSize++;
				arrSize++;
				arrSize++;
				arrSize++;
				arrSize++;
				arrSize++;
				arrSize++;
			}

			qry = qry + " GROUP BY c.contract_department,department,department_name";

			arrSize += filterValues.size();
			Object[] pValues = new Object[arrSize];

			int i = 0;
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				pValues[i++] = obj.getProject_id_fk();
			}
			for (Object v : filterValues) {
				pValues[i++] = v;
			}
			// if (!StringUtils.isEmpty(obj) &&
			// !StringUtils.isEmpty(obj.getContract_id_fk())) {
			// pValues[i++] = obj.getContract_id_fk();
			// }
			// if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getCategory_fk()))
			// {
			// pValues[i++] = obj.getCategory_fk();
			// }
			// if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStatus_fk())) {
			// pValues[i++] = obj.getStatus_fk();
			// }
			// if (!StringUtils.isEmpty(obj) &&
			// !StringUtils.isEmpty(obj.getDepartment_fk())) {
			// pValues[i++] = obj.getDepartment_fk();
			// }
			// if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getHod())) {
			// pValues[i++] = obj.getHod();
			// }
			if (!StringUtils.isEmpty(obj) && !CommonConstants.USER_TYPE_MANAGEMENT.equals(obj.getUser_type())
					&& !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
				pValues[i++] = obj.getUser_id();
				pValues[i++] = obj.getUser_id();
				pValues[i++] = obj.getUser_id();
				pValues[i++] = obj.getUser_id();
				pValues[i++] = obj.getUser_id();
				pValues[i++] = obj.getUser_id();
				pValues[i++] = obj.getUser_id();
			}

			objsList = jdbcTemplate.query(qry, pValues, new BeanPropertyRowMapper<Issue>(Issue.class));
		} catch (Exception e) {
			throw new Exception(e);
		}
		return objsList;
	}

	@Override
	public List<Issue> getCategoryListFilter(Issue obj) throws Exception {
		System.out.println("IssueRepository.getCategoryListFilter()");
		List<Issue> objsList = null;
		try {
			String qry = "SELECT category_fk " + "from issue i "
					+ "LEFT JOIN contract c on i.contract_id_fk = c.contract_id "
					+ "LEFT OUTER JOIN department d ON c.contract_department  = d.department "
					+ "left join \"user\" u on c.hod_user_id_fk = u.user_id "
					+ " where category_fk is not null and category_fk <> '' ";

			int arrSize = 0;
			List<Object> filterValues = new java.util.ArrayList<>();
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				qry = qry + " and project_id_fk = ?";
				arrSize++;
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {
				// qry = qry + " and contract_id_fk = ?";
				// arrSize++;

				String formatted = inParams(obj.getContract_id_fk(), filterValues);
				qry = qry + " and contract_id_fk IN (" + formatted + ")";

			}
			// if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getCategory_fk()))
			// {
			// // qry = qry + " and category_fk = ?";
			// // arrSize++;

			// String formatted = formatMultiSelectIds(obj.getCategory_fk());
			// qry += " and category_fk IN (" + formatted + ")";

			// }
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStatus_fk())) {
				// qry = qry + " and status_fk = ?";
				// arrSize++;

				String formatted = inParams(obj.getStatus_fk(), filterValues);
				qry += " and status_fk IN (" + formatted + ")";

			}

			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_fk())) {
				// qry = qry + " and c.contract_department = ?";
				// arrSize++;

				String formatted = inParams(obj.getDepartment_fk(), filterValues);
				qry += " and c.contract_department IN (" + formatted + ")";
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getHod())) {
				// qry = qry + " and u.user_id = ?";
				// arrSize++;

				String formatted = inParams(obj.getHod(), filterValues);
				qry += " and u.user_id IN (" + formatted + ")";

			}
			if (!StringUtils.isEmpty(obj) && !CommonConstants.USER_TYPE_MANAGEMENT.equals(obj.getUser_type())
					&& !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
				qry = qry
						+ " and (i.responsible_person = ? or i.escalated_to = ? or c.hod_user_id_fk = ? or c.dy_hod_user_id_fk = ? or created_by_user_id_fk = ? "
						+ "or contract_id_fk in(select contract_id_fk from contract_executive where executive_user_id_fk = ?) "
						+ "or location in(select fob_id_fk from fob_contract_responsible_people where responsible_people_id_fk = ?))";
				arrSize++;
				arrSize++;
				arrSize++;
				arrSize++;
				arrSize++;
				arrSize++;
				arrSize++;
			}
			qry = qry + " GROUP BY category_fk ";

			arrSize += filterValues.size();
			Object[] pValues = new Object[arrSize];

			int i = 0;
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				pValues[i++] = obj.getProject_id_fk();
			}
			for (Object v : filterValues) {
				pValues[i++] = v;
			}
			// if (!StringUtils.isEmpty(obj) &&
			// !StringUtils.isEmpty(obj.getContract_id_fk())) {
			// pValues[i++] = obj.getContract_id_fk();
			// }
			// if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getCategory_fk()))
			// {
			// pValues[i++] = obj.getCategory_fk();
			// }
			// if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStatus_fk())) {
			// pValues[i++] = obj.getStatus_fk();
			// }
			// if (!StringUtils.isEmpty(obj) &&
			// !StringUtils.isEmpty(obj.getDepartment_fk())) {
			// pValues[i++] = obj.getDepartment_fk();
			// }
			// if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getHod())) {
			// pValues[i++] = obj.getHod();
			// }
			if (!StringUtils.isEmpty(obj) && !CommonConstants.USER_TYPE_MANAGEMENT.equals(obj.getUser_type())
					&& !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
				pValues[i++] = obj.getUser_id();
				pValues[i++] = obj.getUser_id();
				pValues[i++] = obj.getUser_id();
				pValues[i++] = obj.getUser_id();
				pValues[i++] = obj.getUser_id();
				pValues[i++] = obj.getUser_id();
				pValues[i++] = obj.getUser_id();
			}

			objsList = jdbcTemplate.query(qry, pValues, new BeanPropertyRowMapper<Issue>(Issue.class));
		} catch (Exception e) {
			throw new Exception(e);
		}
		return objsList;
	}

	@Override
	public List<Issue> getResponsiblePersonsListFilter(Issue obj) throws Exception {
		System.out.println("IssueRepository.getResponsiblePersonsListFilter()");
		List<Issue> objsList = null;
		try {
			String qry = "SELECT responsible_person,u.user_name " + "from issue i "
					+ "LEFT JOIN contract c on i.contract_id_fk = c.contract_id "
					+ "LEFT OUTER JOIN department d ON c.contract_department  = d.department "
					+ "left join \"user\" u on i.responsible_person = u.designation "
					+ "where responsible_person is not null and responsible_person <> '' ";

			int arrSize = 0;
			List<Object> filterValues = new java.util.ArrayList<>();
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				qry = qry + " and project_id_fk = ?";
				arrSize++;
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {
				// qry = qry + " and contract_id_fk = ?";
				// arrSize++;

				String formatted = inParams(obj.getContract_id_fk(), filterValues);
				qry = qry + " and contract_id_fk IN (" + formatted + ")";

			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getCategory_fk())) {
				// qry = qry + " and category_fk = ?";
				// arrSize++;

				String formatted = inParams(obj.getCategory_fk(), filterValues);
				qry += " and category_fk IN (" + formatted + ")";

			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStatus_fk())) {
				// qry = qry + " and status_fk = ?";
				// arrSize++;

				String formatted = inParams(obj.getStatus_fk(), filterValues);
				qry += " and status_fk IN (" + formatted + ")";

			}

			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_fk())) {
				// qry = qry + " and c.department_fk = ?";
				// arrSize++;

				String formatted = inParams(obj.getDepartment_fk(), filterValues);
				qry += " and c.contract_department IN (" + formatted + ")";
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getResponsible_person())) {
				// qry = qry + " and responsible_person = ?";
				// arrSize++;

				String formatted = inParams(obj.getResponsible_person(), filterValues);
				qry += " and responsible_person IN (" + formatted + ")";

			}
			if (!StringUtils.isEmpty(obj) && !CommonConstants.USER_TYPE_MANAGEMENT.equals(obj.getUser_type())
					&& !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
				qry = qry
						+ " and (i.responsible_person = ? or i.escalated_to = ? or c.hod_user_id_fk = ? or c.dy_hod_user_id_fk = ? or created_by_user_id_fk = ? "
						+ "or contract_id_fk in(select contract_id_fk from contract_executive where executive_user_id_fk = ?) "
						+ "or location in(select fob_id_fk from fob_contract_responsible_people where responsible_people_id_fk = ?))";
				arrSize++;
				arrSize++;
				arrSize++;
				arrSize++;
				arrSize++;
				arrSize++;
				arrSize++;
			}
			qry = qry + " GROUP BY responsible_person,u.user_name ";

			arrSize += filterValues.size();
			Object[] pValues = new Object[arrSize];

			int i = 0;
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				pValues[i++] = obj.getProject_id_fk();
			}
			for (Object v : filterValues) {
				pValues[i++] = v;
			}
			// if (!StringUtils.isEmpty(obj) &&
			// !StringUtils.isEmpty(obj.getContract_id_fk())) {
			// pValues[i++] = obj.getContract_id_fk();
			// }
			// if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getCategory_fk()))
			// {
			// pValues[i++] = obj.getCategory_fk();
			// }
			// if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStatus_fk())) {
			// pValues[i++] = obj.getStatus_fk();
			// }
			// if (!StringUtils.isEmpty(obj) &&
			// !StringUtils.isEmpty(obj.getDepartment_fk())) {
			// pValues[i++] = obj.getDepartment_fk();
			// }
			// if (!StringUtils.isEmpty(obj) &&
			// !StringUtils.isEmpty(obj.getResponsible_person())) {
			// pValues[i++] = obj.getResponsible_person();
			// }
			if (!StringUtils.isEmpty(obj) && !CommonConstants.USER_TYPE_MANAGEMENT.equals(obj.getUser_type())
					&& !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
				pValues[i++] = obj.getUser_id();
				pValues[i++] = obj.getUser_id();
				pValues[i++] = obj.getUser_id();
				pValues[i++] = obj.getUser_id();
				pValues[i++] = obj.getUser_id();
				pValues[i++] = obj.getUser_id();
				pValues[i++] = obj.getUser_id();
			}

			objsList = jdbcTemplate.query(qry, pValues, new BeanPropertyRowMapper<Issue>(Issue.class));
		} catch (Exception e) {
			throw new Exception(e);
		}
		return objsList;
	}

	@Override
	public List<Issue> getStatusListFilter(Issue obj) throws Exception {
		System.out.println("IssueRepository.getStatusListFilter()");
		List<Issue> objsList = null;
		try {
			String qry = "SELECT status_fk " + "from issue i "
					+ "LEFT JOIN contract c on i.contract_id_fk = c.contract_id "
					+ "LEFT OUTER JOIN department d ON c.contract_department  = d.department "
					+ "left join \"user\" u on c.hod_user_id_fk = u.user_id "
					+ "where status_fk is not null and status_fk <> '' ";

			int arrSize = 0;
			List<Object> filterValues = new java.util.ArrayList<>();
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				qry = qry + " and project_id_fk = ?";
				arrSize++;
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {
				// qry = qry + " and contract_id_fk = ?";
				// arrSize++;

				String formatted = inParams(obj.getContract_id_fk(), filterValues);
				qry = qry + " and contract_id_fk IN (" + formatted + ")";
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getCategory_fk())) {
				// qry = qry + " and category_fk = ?";
				// arrSize++;

				String formatted = inParams(obj.getCategory_fk(), filterValues);
				qry += " and category_fk IN (" + formatted + ")";

			}
			// if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStatus_fk())) {
			// // qry = qry + " and status_fk = ?";
			// // arrSize++;

			// String formatted = formatMultiSelectIds(obj.getStatus_fk());
			// qry += " and status_fk IN (" + formatted + ")";

			// }

			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_fk())) {
				// qry = qry + " and c.contract_department = ?";
				// arrSize++;

				String formatted = inParams(obj.getDepartment_fk(), filterValues);
				qry += " and c.contract_department IN (" + formatted + ")";
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getHod())) {
				// qry = qry + " and u.user_id = ?";
				// arrSize++;

				String formatted = inParams(obj.getHod(), filterValues);
				qry += " and u.user_id IN (" + formatted + ")";

			}
			if (!StringUtils.isEmpty(obj) && !CommonConstants.USER_TYPE_MANAGEMENT.equals(obj.getUser_type())
					&& !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
				qry = qry
						+ " and (i.responsible_person = ? or i.escalated_to = ? or c.hod_user_id_fk = ? or c.dy_hod_user_id_fk = ? or created_by_user_id_fk = ? "
						+ "or contract_id_fk in(select contract_id_fk from contract_executive where executive_user_id_fk = ?) "
						+ "or location in(select fob_id_fk from fob_contract_responsible_people where responsible_people_id_fk = ?))";
				arrSize++;
				arrSize++;
				arrSize++;
				arrSize++;
				arrSize++;
				arrSize++;
				arrSize++;
			}
			qry = qry + " GROUP BY status_fk ";

			arrSize += filterValues.size();
			Object[] pValues = new Object[arrSize];

			int i = 0;
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				pValues[i++] = obj.getProject_id_fk();
			}
			for (Object v : filterValues) {
				pValues[i++] = v;
			}
			// if (!StringUtils.isEmpty(obj) &&
			// !StringUtils.isEmpty(obj.getContract_id_fk())) {
			// pValues[i++] = obj.getContract_id_fk();
			// }
			// if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getCategory_fk()))
			// {
			// pValues[i++] = obj.getCategory_fk();
			// }
			// if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStatus_fk())) {
			// pValues[i++] = obj.getStatus_fk();
			// }
			// if (!StringUtils.isEmpty(obj) &&
			// !StringUtils.isEmpty(obj.getDepartment_fk())) {
			// pValues[i++] = obj.getDepartment_fk();
			// }
			// if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getHod())) {
			// pValues[i++] = obj.getHod();
			// }
			if (!StringUtils.isEmpty(obj) && !CommonConstants.USER_TYPE_MANAGEMENT.equals(obj.getUser_type())
					&& !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
				pValues[i++] = obj.getUser_id();
				pValues[i++] = obj.getUser_id();
				pValues[i++] = obj.getUser_id();
				pValues[i++] = obj.getUser_id();
				pValues[i++] = obj.getUser_id();
				pValues[i++] = obj.getUser_id();
				pValues[i++] = obj.getUser_id();
			}

			objsList = jdbcTemplate.query(qry, pValues, new BeanPropertyRowMapper<Issue>(Issue.class));
		} catch (Exception e) {
			throw new Exception(e);
		}
		return objsList;
	}

	@Override
	public List<Issue> getHODListFilterInIssue(Issue obj) throws Exception {
		System.out.println("IssueRepository.getHODListFilterInIssue()");
		List<Issue> objsList = null;
		try {
			String qry = "SELECT hod_user_id_fk, u.user_name, u.designation " + "from issue i "
					+ "LEFT JOIN contract c on i.contract_id_fk = c.contract_id "
					+ "LEFT OUTER JOIN department d ON c.contract_department  = d.department "
					+ "left join \"user\" u on c.hod_user_id_fk = u.user_id "
					+ "where hod_user_id_fk is not null and hod_user_id_fk <> '' ";

			int arrSize = 0;
			List<Object> filterValues = new java.util.ArrayList<>();
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				qry = qry + " and project_id_fk = ?";
				arrSize++;
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {
				// qry = qry + " and contract_id_fk = ?";
				// arrSize++;

				String formatted = inParams(obj.getContract_id_fk(), filterValues);
				qry = qry + " and contract_id_fk IN (" + formatted + ")";

			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getCategory_fk())) {
				// qry = qry + " and category_fk = ?";
				// arrSize++;

				String formatted = inParams(obj.getCategory_fk(), filterValues);
				qry += " and category_fk IN (" + formatted + ")";

			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStatus_fk())) {
				// qry = qry + " and status_fk = ?";
				// arrSize++;

				String formatted = inParams(obj.getStatus_fk(), filterValues);
				qry += " and status_fk IN (" + formatted + ")";

			}

			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_fk())) {
				// qry = qry + " and c.department_fk = ?";
				// arrSize++;

				String formatted = inParams(obj.getDepartment_fk(), filterValues);
				qry += " and c.contract_department IN (" + formatted + ")";
			}
			// if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getHod())) {
			// // qry = qry + " and u.designation = ?";
			// // arrSize++;

			// String formatted = formatMultiSelectIds(obj.getHod());
			// qry += " and u.designation IN (" + formatted + ")";

			// }

			if (!StringUtils.isEmpty(obj) && !CommonConstants.USER_TYPE_MANAGEMENT.equals(obj.getUser_type())
					&& !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
				qry = qry
						+ " and (i.responsible_person = ? or i.escalated_to = ? or c.hod_user_id_fk = ? or c.dy_hod_user_id_fk = ? or created_by_user_id_fk = ? "
						+ "or contract_id_fk in(select contract_id_fk from contract_executive where executive_user_id_fk = ?) "
						+ "or location in(select fob_id_fk from fob_contract_responsible_people where responsible_people_id_fk = ?))";
				arrSize++;
				arrSize++;
				arrSize++;
				arrSize++;
				arrSize++;
				arrSize++;
				arrSize++;
			}
			qry = qry
					+ " group by  u.user_name, u.designation,hod_user_id_fk ORDER BY case when u.designation='ED Civil' then 1 "
					+ "   when u.designation='CPM I' then 2 " + "   when u.designation='CPM II' then 3"
					+ "   when u.designation='CPM III' then 4 " + "   when u.designation='CPM V' then 5"
					+ "   when u.designation='CE' then 6 " + "   when u.designation='ED S&T' then 7 "
					+ "   when u.designation='CSTE' then 8" + "   when u.designation='GM Electrical' then 9"
					+ "   when u.designation='CEE Project I' then 10" + "   when u.designation='CEE Project II' then 11"
					+ "   when u.designation='ED Finance & Planning' then 12"
					+ "   when u.designation='AGM Civil' then 13" + "   when u.designation='DyCPM Civil' then 14"
					+ "   when u.designation='DyCPM III' then 15" + "   when u.designation='DyCPM V' then 16"
					+ "   when u.designation='DyCE EE' then 17" + "   when u.designation='DyCE Badlapur' then 18"
					+ "   when u.designation='DyCPM Pune' then 19" + "   when u.designation='DyCE Proj' then 20"
					+ "   when u.designation='DyCEE I' then 21" + "   when u.designation='DyCEE Projects' then 22"
					+ "   when u.designation='DyCEE PSI' then 23" + "   when u.designation='DyCSTE I' then 24"
					+ "   when u.designation='DyCSTE IT' then 25" + "   when u.designation='DyCSTE Projects' then 26"
					+ "   when u.designation='XEN Consultant' then 27" + "   when u.designation='AEN Adhoc' then 28"
					+ "   when u.designation='AEN Project' then 29" + "   when u.designation='AEN P-Way' then 30"
					+ "   when u.designation='AEN' then 31" + "   when u.designation='Sr Manager Signal' then 32 "
					+ "   when u.designation='Manager Signal' then 33"
					+ "   when u.designation='Manager Civil' then 34 " + "   when u.designation='Manager OHE' then 35"
					+ "   when u.designation='Manager GS' then 36" + "   when u.designation='Manager Finance' then 37"
					+ "   when u.designation='Planning Manager' then 38"
					+ "   when u.designation='Manager Project' then 39" + "   when u.designation='Manager' then 40 "
					+ "   when u.designation='SSE' then 41" + "   when u.designation='SSE Project' then 42"
					+ "   when u.designation='SSE Works' then 43" + "   when u.designation='SSE Drg' then 44"
					+ "   when u.designation='SSE BR' then 45" + "   when u.designation='SSE P-Way' then 46"
					+ "   when u.designation='SSE OHE' then 47" + "   when u.designation='SPE' then 48"
					+ "   when u.designation='PE' then 49" + "   when u.designation='JE' then 50"
					+ "   when u.designation='Demo-HOD-Elec' then 51" + "   when u.designation='Demo-HOD-Engg' then 52"
					+ "   when u.designation='Demo-HOD-S&T' then 53" + "" + "   end asc";

			arrSize += filterValues.size();
			Object[] pValues = new Object[arrSize];

			int i = 0;
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				pValues[i++] = obj.getProject_id_fk();
			}
			for (Object v : filterValues) {
				pValues[i++] = v;
			}
			// if (!StringUtils.isEmpty(obj) &&
			// !StringUtils.isEmpty(obj.getContract_id_fk())) {
			// pValues[i++] = obj.getContract_id_fk();
			// }
			// if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getCategory_fk()))
			// {
			// pValues[i++] = obj.getCategory_fk();
			// }
			// if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStatus_fk())) {
			// pValues[i++] = obj.getStatus_fk();
			// }
			// if (!StringUtils.isEmpty(obj) &&
			// !StringUtils.isEmpty(obj.getDepartment_fk())) {
			// pValues[i++] = obj.getDepartment_fk();
			// }
			// if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getHod())) {
			// pValues[i++] = obj.getHod();
			// }

			if (!StringUtils.isEmpty(obj) && !CommonConstants.USER_TYPE_MANAGEMENT.equals(obj.getUser_type())
					&& !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
				pValues[i++] = obj.getUser_id();
				pValues[i++] = obj.getUser_id();
				pValues[i++] = obj.getUser_id();
				pValues[i++] = obj.getUser_id();
				pValues[i++] = obj.getUser_id();
				pValues[i++] = obj.getUser_id();
				pValues[i++] = obj.getUser_id();
			}

			objsList = jdbcTemplate.query(qry, pValues, new BeanPropertyRowMapper<Issue>(Issue.class));
		} catch (Exception e) {
			throw new Exception(e);
		}
		return objsList;
	}

	@Override
	public List<Issue> getIssuesList(Issue obj) throws Exception {
		System.out.println("IssueRepository.getIssuesList()");
		List<Issue> objsList = null;
		try {
			String qry = "select issue_id,contract_id_fk,d.department_name,c.contract_short_name,title,"
					+ "TO_CHAR(i.date,'DD-Mon-YY') AS date,"
					+ "location,reported_by,responsible_person,c.department_fk,"
					+ "priority_fk,category_fk,status_fk,corrective_measure,"
					+ "TO_CHAR(i.resolved_date,'DD-Mon-YY') AS resolved_date,"
					+ "escalated_to,i.remarks,contract_name,i.project_id_fk,project_name,"
					+ "i.zonal_railway_fk,r.railway_name," + "u2.designation as responsible_person_designation,"
					+ "u3.designation as escalated_to_designation,"
					+ "TO_CHAR(i.assigned_date,'DD-Mon-YY') AS assigned_date,"
					+ "c.hod_user_id_fk,c.dy_hod_user_id_fk,created_by_user_id_fk," + "other_organization,"
					+ "TO_CHAR(i.created_date,'DD-Mon-YY') AS created_date,"
					+ "TO_CHAR(i.escalation_date,'DD-Mon-YY') AS escalation_date," + "other_org_resposible_person_name,"
					+ "other_org_resposible_person_designation," + "description,i.modified_by,"
					+ "TO_CHAR(i.modified_date,'DD-MM-YYYY') AS modified_date " + "from issue i "
					+ "LEFT JOIN \"user\" u2 ON i.responsible_person = u2.user_id "
					+ "LEFT JOIN \"user\" u3 ON i.escalated_to = u3.user_id "
					+ "LEFT JOIN contract c ON i.contract_id_fk = c.contract_id "
					+ "LEFT JOIN \"user\" u ON c.hod_user_id_fk = u.user_id "
					+ "LEFT JOIN project p ON c.project_id_fk = p.project_id "
					+ "LEFT JOIN department d ON c.contract_department = d.department "
					+ "LEFT JOIN railway r ON i.zonal_railway_fk = r.railway_id " + "WHERE issue_id IS NOT NULL";
			int arrSize = 0;
			List<Object> filterValues = new java.util.ArrayList<>();
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				qry = qry + " and project_id_fk = ?";
				arrSize++;
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {
				// qry = qry + " and contract_id_fk = ?";
				// arrSize++;

				String formatted = inParams(obj.getContract_id_fk(), filterValues);
				qry = qry + " and contract_id_fk IN (" + formatted + ")";
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getHod())) {
				// qry = qry + " and u.user_id = ?";
				// arrSize++;

				String formatted = inParams(obj.getHod(), filterValues);
				qry += " and u.user_id IN (" + formatted + ")";
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getCategory_fk())) {
				// qry = qry + " and category_fk = ?";
				// arrSize++;

				String formatted = inParams(obj.getCategory_fk(), filterValues);
				qry += " and category_fk IN (" + formatted + ")";
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStatus_fk())) {
				// qry = qry + " and status_fk = ?";
				// arrSize++;

				String formatted = inParams(obj.getStatus_fk(), filterValues);
				qry += " and status_fk IN (" + formatted + ")";
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_fk())) {
				// qry = qry + " and c.contract_department = ?";
				// arrSize++;

				String formatted = inParams(obj.getDepartment_fk(), filterValues);
				qry += " and c.contract_department IN (" + formatted + ")";
			}

			// Responsible Organization filter (multi-select, comma-separated), passed as parameters.
			List<String> responsibleOrgs = new java.util.ArrayList<>();
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getOther_organization())) {
				for (String v : obj.getOther_organization().split(",")) {
					if (!v.trim().isEmpty())
						responsibleOrgs.add(v.trim());
				}
			}
			if (!responsibleOrgs.isEmpty()) {
				qry += " and i.other_organization IN ("
						+ String.join(",", java.util.Collections.nCopies(responsibleOrgs.size(), "?")) + ")";
				arrSize += responsibleOrgs.size();
			}

			if (!StringUtils.isEmpty(obj) && !CommonConstants.USER_TYPE_MANAGEMENT.equals(obj.getUser_type())
					&& !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
				qry = qry
						+ " and (i.responsible_person = ? or i.escalated_to = ? or c.hod_user_id_fk = ? or c.dy_hod_user_id_fk = ? or created_by_user_id_fk = ? "
						+ "or contract_id_fk in(select contract_id_fk from contract_executive where executive_user_id_fk = ?) "
						+ "or location in(select fob_id_fk from fob_contract_responsible_people where responsible_people_id_fk = ?) " 
						+ "or (i.status_fk = ? and " + VERIFIER_CONDITION + "))";
				arrSize++;
				arrSize++;
				arrSize++;
				arrSize++;
				arrSize++;
				arrSize++;
				arrSize++;
				arrSize+=2;
			}

			// issues waiting for verification, or rejected, are seen only by the raiser and the verifier (and IT Admin).
            boolean hideUnverified = !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code());
            if (hideUnverified) {
                qry = qry + " and (i.status_fk is null or i.status_fk not in (?, ?) or i.created_by_user_id_fk = ? or "
                        + VERIFIER_CONDITION + ")";
                arrSize += 4;
            }

			
			arrSize += filterValues.size();
			Object[] pValues = new Object[arrSize];

			int i = 0;
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				pValues[i++] = obj.getProject_id_fk();
			}
			for (Object v : filterValues) {
				pValues[i++] = v;
			}
			for (String org : responsibleOrgs) {
				pValues[i++] = org;
			}
			// if (!StringUtils.isEmpty(obj) &&
			// !StringUtils.isEmpty(obj.getContract_id_fk())) {
			// pValues[i++] = obj.getContract_id_fk();
			// }
			// if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getHod())) {
			// pValues[i++] = obj.getHod();
			// }
			// if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getCategory_fk()))
			// {
			// pValues[i++] = obj.getCategory_fk();
			// }
			// if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStatus_fk())) {
			// pValues[i++] = obj.getStatus_fk();
			// }
			// if (!StringUtils.isEmpty(obj) &&
			// !StringUtils.isEmpty(obj.getDepartment_fk())) {
			// pValues[i++] = obj.getDepartment_fk();
			// }

			if (!StringUtils.isEmpty(obj) && !CommonConstants.USER_TYPE_MANAGEMENT.equals(obj.getUser_type())
					&& !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
				pValues[i++] = obj.getUser_id();
				pValues[i++] = obj.getUser_id();
				pValues[i++] = obj.getUser_id();
				pValues[i++] = obj.getUser_id();
				pValues[i++] = obj.getUser_id();
				pValues[i++] = obj.getUser_id();
				pValues[i++] = obj.getUser_id();
				pValues[i++] = CommonConstants.ISSUE_STATUS_TO_BE_VERIFIED;
				pValues[i++] = obj.getUser_id(); 
			}
			if (hideUnverified) {
                pValues[i++] = CommonConstants.ISSUE_STATUS_TO_BE_VERIFIED;
                pValues[i++] = CommonConstants.ISSUE_STATUS_REJECTED;
                pValues[i++] = obj.getUser_id();
                pValues[i++] = obj.getUser_id();
            }


			objsList = jdbcTemplate.query(qry, pValues, new BeanPropertyRowMapper<Issue>(Issue.class));
		} catch (Exception e) {
			e.printStackTrace();
			throw new Exception(e);
		}
		return objsList;
	}

	@Override
	public List<Issue> getProjectsListForIssueForm(Issue obj) throws Exception {
		System.out.println("IssueRepository.getProjectsListForIssueForm()");
		List<Issue> objsList = null;
		try {
			String qry = "";

			if (CommonConstants.USER_TYPE_MANAGEMENT.equals(obj.getUser_type())
					|| CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
				qry = "select distinct project_id_fk,project_name " + "from contract c "
						+ "LEFT JOIN project p ON c.project_id_fk = p.project_id "
						+ "where contract_status_fk IN('In Progress','Not Started') ";
			} else {
				qry = "SELECT distinct project_id_fk,project_name " + "FROM contract c "
						+ "LEFT JOIN project p ON c.project_id_fk = p.project_id "
						+ "where contract_status_fk IN('In Progress','Not Started') ";
			}
			int arrSize = 0;

			if (!CommonConstants.USER_TYPE_MANAGEMENT.equals(obj.getUser_type())
					&& !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
				qry = qry + "AND (hod_user_id_fk = ? or dy_hod_user_id_fk = ? "
						+ "or contract_id in(select contract_id_fk from contract_executive where executive_user_id_fk = ?) "
						+ "or contract_id in(select contract_id_fk from structure_contract_responsible_people where responsible_people_id_fk = ?) "
						+ "or contract_id in(select contract_id_fk from fob_contract_responsible_people where fob_id_fk in(select fob_id_fk from fob_contract_responsible_people where responsible_people_id_fk = ?)) "
						+ ")";

				arrSize = arrSize + 5;
			}

			Object[] pValues = new Object[arrSize];

			int i = 0;
			if (!CommonConstants.USER_TYPE_MANAGEMENT.equals(obj.getUser_type())
					&& !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
				pValues[i++] = obj.getUser_id();
				pValues[i++] = obj.getUser_id();
				pValues[i++] = obj.getUser_id();
				pValues[i++] = obj.getUser_id();
				pValues[i++] = obj.getUser_id();
			}
			qry = qry + " order by c.project_id_fk asc";

			objsList = jdbcTemplate.query(qry, pValues, new BeanPropertyRowMapper<Issue>(Issue.class));
		} catch (Exception e) {
			throw new Exception(e);
		}
		return objsList;
	}

	@Override
	public List<Issue> getContractsListForIssueForm(Issue obj) throws Exception {
		System.out.println("IssueRepository.getContractsListForIssueForm()");
		List<Issue> objsList = null;
		try {
			String qry = "";
			if (CommonConstants.USER_TYPE_MANAGEMENT.equals(obj.getUser_type())
					|| CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
				qry = "select contract_id as contract_id_fk,contract_name,contract_short_name,project_id_fk,"
						+ "hod_user_id_fk,dy_hod_user_id_fk,contract_type_fk " + "from contract c "
						+ "where contract_status_fk IN('In Progress','Not Started','Not Awarded') ";
			} else {
				qry = "SELECT contract_id as contract_id_fk,contract_name,contract_short_name,project_id_fk,"
						+ "hod_user_id_fk,dy_hod_user_id_fk,contract_type_fk " + "FROM contract c "
						+ "where contract_status_fk IN('In Progress','Not Started','Not Awarded') ";
			}
			int arrSize = 0;
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				qry = qry + " and c.project_id_fk = ? ";
				arrSize++;
			}

			if (!CommonConstants.USER_TYPE_MANAGEMENT.equals(obj.getUser_type())
					&& !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
				qry = qry + " AND (hod_user_id_fk = ? or dy_hod_user_id_fk = ? "
						+ "or contract_id in(select contract_id_fk from contract_executive where executive_user_id_fk = ?) "
						+ "or contract_id in(select contract_id_fk from structure_contract_responsible_people where responsible_people_id_fk = ?) "
						+ "or contract_id in(select contract_id_fk from fob_contract_responsible_people where fob_id_fk in(select fob_id_fk from fob_contract_responsible_people where responsible_people_id_fk = ?)) "
						+ ")";

				arrSize = arrSize + 5;
			}

			Object[] pValues = new Object[arrSize];
			int i = 0;
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				pValues[i++] = obj.getProject_id_fk();
			}
			if (!CommonConstants.USER_TYPE_MANAGEMENT.equals(obj.getUser_type())
					&& !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
				pValues[i++] = obj.getUser_id();
				pValues[i++] = obj.getUser_id();
				pValues[i++] = obj.getUser_id();
				pValues[i++] = obj.getUser_id();
				pValues[i++] = obj.getUser_id();
			}
			qry = qry
					+ " group by contract_id,contract_name,contract_short_name,project_id_fk,hod_user_id_fk,dy_hod_user_id_fk,contract_type_fk order by contract_id asc ";

			objsList = jdbcTemplate.query(qry, pValues, new BeanPropertyRowMapper<Issue>(Issue.class));

		} catch (Exception e) {
			throw new Exception(e);
		}
		return objsList;
	}

	@Override
	public List<Issue> getIssuesStatusList() throws Exception {
		System.out.println("IssueRepository.getIssuesStatusList()");
		List<Issue> objsList = null;
		try {
			String qry = "select status from issue_status where status not in (?, ?)";
			objsList = jdbcTemplate.query(qry, new BeanPropertyRowMapper<Issue>(Issue.class),
                    CommonConstants.ISSUE_STATUS_TO_BE_VERIFIED, CommonConstants.ISSUE_STATUS_REJECTED);
		} catch (Exception e) {
			throw new Exception(e);
		}
		return objsList;
	}

	@Override
	public List<Issue> getIssueTitlesList(Issue obj) throws Exception {
		System.out.println("IssueRepository.getIssueTitlesList()");
		List<Issue> objsList = null;
		try {
			// One row per title (a title stored under several issues_related_to values is listed once).
			String qry = "select short_description,MIN(issues_related_to) as issues_related_to from issue_category_title ";
			int arraSize = 0;
			if (!StringUtils.isEmpty(obj.getCategory_fk())) {
				qry = qry + "where issue_category_fk = ? ";
				arraSize++;
			}
			qry = qry + "group by short_description order by short_description ";
			Object[] pValues = new Object[arraSize];
			int i = 0;
			if (!StringUtils.isEmpty(obj.getCategory_fk())) {
				pValues[i++] = obj.getCategory_fk();
			}
			objsList = jdbcTemplate.query(qry, pValues, new BeanPropertyRowMapper<Issue>(Issue.class));
		} catch (Exception e) {
			throw new Exception(e);
		}
		return objsList;
	}

	@Override
	public List<Issue> getDepartmentList() throws Exception {
		System.out.println("IssueRepository.getDepartmentList()");
		List<Issue> objsList = null;
		try {
			String qry = "select department as department_fk,department_name from department where department <> 'MGMT'";
			objsList = jdbcTemplate.query(qry, new BeanPropertyRowMapper<Issue>(Issue.class));
		} catch (Exception e) {
			throw new Exception(e);
		}
		return objsList;
	}

	@Override
	public List<Issue> getRailwayList() throws Exception {
		System.out.println("IssueRepository.getRailwayList()");
		List<Issue> objsList = null;
		try {
			String qry = "SELECT railway_id,railway_name from railway";
//					+ " WHERE railway_id <> 'Con' and railway_id='MRVC' ORDER BY case when railway_id='MRVC' then 1" + 
//					"when railway_id='CR' then 2 when railway_id='WR' then 3 when railway_id='Others' then 4 end asc";
			objsList = jdbcTemplate.query(qry, new BeanPropertyRowMapper<Issue>(Issue.class));
		} catch (Exception e) {
			throw new Exception(e);
		}
		return objsList;
	}

	@Override
	public List<Issue> getReportedByList() throws Exception {
		System.out.println("IssueRepository.getReportedByList()");
		List<Issue> objsList = null;
		try {
			String qry = "SELECT user_id as reported_by_user_id,designation as reported_by_designation "
					+ "FROM \"user\" " + "where user_type_fk = ? group by user_id,designation order by designation";

			Object[] pValues = new Object[] { CommonConstants.USER_TYPE_HOD };

			objsList = jdbcTemplate.query(qry, pValues, new BeanPropertyRowMapper<Issue>(Issue.class));
		} catch (Exception e) {
			throw new Exception(e);
		}
		return objsList;
	}

	@Override
	public List<Issue> getResponsiblePersonList(Issue obj) throws Exception {
		System.out.println("IssueRepository.getResponsiblePersonList()");
		List<Issue> objsList = null;
		try {
			String qry = "SELECT user_id as responsible_person_user_id,designation as responsible_person_designation, user_name as responsible_person "
					+ "FROM \"user\" " + "where user_type_fk = ? ";
			int arrSize = 1;
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_name())) {
				qry = qry + "and department_fk = (select department from department where department_name = ?)";
				arrSize++;
			}
			qry = qry + "group by user_id,designation,user_name order by designation";
			Object[] pValues = new Object[arrSize];
			int i = 0;
			pValues[i++] = CommonConstants.USER_TYPE_DYHOD;
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_name())) {
				pValues[i++] = obj.getDepartment_name();
			}

			objsList = jdbcTemplate.query(qry, pValues, new BeanPropertyRowMapper<Issue>(Issue.class));
		} catch (Exception e) {
			throw new Exception(e);
		}
		return objsList;
	}

	@Override
	public List<Issue> getEscalatedToList() throws Exception {
		System.out.println("IssueRepository.getEscalatedToList()");
		List<Issue> objsList = null;
		try {
			String qry = "SELECT user_id as escalated_to_user_id,user_name,designation as escalated_to_designation "
					+ "FROM \"user\" "
					+ "where (user_type_fk = ? or user_type_fk = ?) group by user_id,designation, user_name order by designation";

			Object[] pValues = new Object[] { CommonConstants.USER_TYPE_HOD, CommonConstants.USER_TYPE_MANAGEMENT };

			objsList = jdbcTemplate.query(qry, pValues, new BeanPropertyRowMapper<Issue>(Issue.class));
		} catch (Exception e) {
			throw new Exception(e);
		}
		return objsList;
	}

	@Override
	public List<Issue> getOtherOrganizationsList() throws Exception {
		System.out.println("IssueRepository.getOtherOrganizationsList()");
		List<Issue> objsList = null;
		try {
			// "Responsible Organization (Pending with)" uses the Contractor Specialization
			// list (Reference Forms -> Contracts), not issue_other_organization.
			String qry = "SELECT contractor_specialization as other_organization from contractor_specialization "
					+ "order by contractor_specialization";
			objsList = jdbcTemplate.query(qry, new BeanPropertyRowMapper<Issue>(Issue.class));
		} catch (Exception e) {
			throw new Exception(e);
		}
		return objsList;
	}

	@Override
	public List<Issue> getIssueFileTypes() throws Exception {
		System.out.println("IssueRepository.getIssueFileTypes()");
		List<Issue> objsList = null;
		try {
			String qry = "SELECT issue_file_type from issue_file_type";
			objsList = jdbcTemplate.query(qry, new BeanPropertyRowMapper<Issue>(Issue.class));
		} catch (Exception e) {
			throw new Exception(e);
		}
		return objsList;
	}

	@Override
	public List<Issue> getStructures(Issue obj) throws Exception {
		System.out.println("IssueRepository.getStructures()");
		List<Issue> objsList = null;
		try {
			String qry = "select distinct structure from activities_view ";
			int arraSize = 0;
			if (!StringUtils.isEmpty(obj.getContract_id())) {
				qry = qry + "where contract_id = ? ";
				arraSize++;
			}
			Object[] pValues = new Object[arraSize];
			int i = 0;
			if (!StringUtils.isEmpty(obj.getContract_id())) {
				pValues[i++] = obj.getContract_id();
			}
			objsList = jdbcTemplate.query(qry, pValues, new BeanPropertyRowMapper<Issue>(Issue.class));
		} catch (Exception e) {
			throw new Exception(e);
		}
		return objsList;
	}

	@Override
	public List<Issue> getComponents(Issue obj) throws Exception {
		System.out.println("IssueRepository.getComponents()");
		List<Issue> objsList = null;
		try {
			String qry = "select distinct component from activities_view ";
			int arraSize = 0;
			if (!StringUtils.isEmpty(obj.getContract_id())) {
				qry = qry + "where contract_id = ? ";
				arraSize++;
			}
			Object[] pValues = new Object[arraSize];
			int i = 0;
			if (!StringUtils.isEmpty(obj.getContract_id())) {
				pValues[i++] = obj.getContract_id();
			}
			objsList = jdbcTemplate.query(qry, pValues, new BeanPropertyRowMapper<Issue>(Issue.class));
		} catch (Exception e) {
			throw new Exception(e);
		}
		return objsList;
	}

	/**
	 * Structure types for a contract. Built from the same base as the Structure
	 * list (structures that have P6 activities under the contract), so every type
	 * offered has at least one structure under it.
	 */
	@Override
	public List<Issue> getStructureTypeListForIssue(Issue obj) throws Exception {
		System.out.println("IssueRepository.getStructureTypeListForIssue()");
		List<Issue> objsList = null;
		try {
			if (StringUtils.isEmpty(obj.getContract_id_fk())) {
				return List.of();
			}
			String qry = "select distinct st.structure_type from p6_activities a "
					+ "join structure s on s.structure_id = a.structure_id_fk "
					+ "join structure_type st on st.structure_type = s.structure_type_fk "
					+ "where a.contract_id_fk = ? order by st.structure_type";
			objsList = jdbcTemplate.query(qry, new Object[] { obj.getContract_id_fk() },
					new BeanPropertyRowMapper<Issue>(Issue.class));
		} catch (Exception e) {
			throw new Exception(e);
		}
		return objsList;
	}

	/** Structures for a contract, optionally narrowed to the selected structure types. Returns id + name (names repeat). */
	@Override
	public List<Issue> getStructureListForIssue(Issue obj) throws Exception {
		System.out.println("IssueRepository.getStructureListForIssue()");
		List<Issue> objsList = null;
		try {
			if (StringUtils.isEmpty(obj.getContract_id_fk())) {
				return List.of();
			}
			String qry = "select distinct s.structure_id, s.structure, s.structure_type_fk as structure_type "
					+ "from p6_activities a join structure s on s.structure_id = a.structure_id_fk "
					+ "where a.contract_id_fk = ? ";
			List<Object> pValues = new java.util.ArrayList<>();
			pValues.add(obj.getContract_id_fk());
			List<String> types = cleanTypes(obj.getStructure_types());
			if (!types.isEmpty()) {
				qry = qry + "and s.structure_type_fk IN ("
						+ String.join(",", java.util.Collections.nCopies(types.size(), "?")) + ") ";
				pValues.addAll(types);
			}
			qry = qry + "order by s.structure, s.structure_id";
			objsList = jdbcTemplate.query(qry, pValues.toArray(), new BeanPropertyRowMapper<Issue>(Issue.class));
		} catch (Exception e) {
			throw new Exception(e);
		}
		return objsList;
	}

	/** Components of the selected structures (by id) under a contract, each tagged with its structure. */
	@Override
	public List<Issue> getComponentListForIssue(Issue obj) throws Exception {
		System.out.println("IssueRepository.getComponentListForIssue()");
		List<Issue> objsList = null;
		try {
			List<Integer> structureIds = toStructureIds(obj.getStructure_ids());
			if (StringUtils.isEmpty(obj.getContract_id_fk()) || structureIds.isEmpty()) {
				return List.of();
			}
			String placeholders = String.join(",", java.util.Collections.nCopies(structureIds.size(), "?"));
			String qry = "select distinct a.structure_id_fk as structure_id, s.structure, a.component "
					+ "from p6_activities a join structure s on s.structure_id = a.structure_id_fk "
					+ "where a.contract_id_fk = ? and a.structure_id_fk in (" + placeholders + ") "
					+ "and a.component is not null and a.component <> '' "
					+ "order by s.structure, a.component";
			List<Object> pValues = new java.util.ArrayList<>();
			pValues.add(obj.getContract_id_fk());
			pValues.addAll(structureIds);
			objsList = jdbcTemplate.query(qry, pValues.toArray(), new BeanPropertyRowMapper<Issue>(Issue.class));
		} catch (Exception e) {
			throw new Exception(e);
		}
		return objsList;
	}

	private static String norm(String value) {
		return value == null ? "" : value.trim();
	}

	/** True when the form value differs from the saved one (null and blank count as the same). */
	private static boolean changed(String newValue, String oldValue) {
		return !norm(newValue).equals(norm(oldValue));
	}

	/** Like changed(), but 100 and 100.00 are the same chainage. */
	private static boolean numberChanged(String newValue, String oldValue) {
		String a = norm(newValue), b = norm(oldValue);
		if (a.isEmpty() || b.isEmpty()) {
			return !a.equals(b);
		}
		try {
			return new java.math.BigDecimal(a).compareTo(new java.math.BigDecimal(b)) != 0;
		} catch (NumberFormatException e) {
			return !a.equals(b);
		}
	}

	private static java.util.Set<Integer> structureIdsOf(Issue obj) throws Exception {
		String[] ids = StringUtils.isEmpty(obj.getStructure_ids_json()) ? new String[0]
				: new com.fasterxml.jackson.databind.ObjectMapper().readValue(obj.getStructure_ids_json(), String[].class);
		return new java.util.HashSet<>(toStructureIds(ids));
	}

	private static java.util.Set<Integer> savedStructureIds(Issue issue) {
		java.util.Set<Integer> out = new java.util.HashSet<>();
		if (issue.getIssueStructuresList() != null) {
			for (Issue s : issue.getIssueStructuresList()) {
				out.addAll(toStructureIds(new String[] { s.getStructure_id() }));
			}
		}
		return out;
	}

	/** Components as "structureId|component", only those under a selected structure (as saveIssueStructures keeps them). */
	private static java.util.Set<String> componentsOf(Issue obj) throws Exception {
		java.util.Set<String> out = new java.util.HashSet<>();
		if (StringUtils.isEmpty(obj.getComponents_json())) {
			return out;
		}
		java.util.Set<Integer> structureIds = structureIdsOf(obj);
		List<java.util.Map<String, String>> components = new com.fasterxml.jackson.databind.ObjectMapper().readValue(
				obj.getComponents_json(),
				new com.fasterxml.jackson.core.type.TypeReference<List<java.util.Map<String, String>>>() {
				});
		for (java.util.Map<String, String> c : components) {
			List<Integer> sid = toStructureIds(new String[] { c.get("structure_id") });
			if (!sid.isEmpty() && structureIds.contains(sid.get(0)) && !StringUtils.isEmpty(c.get("component"))) {
				out.add(sid.get(0) + "|" + c.get("component"));
			}
		}
		return out;
	}

	private static java.util.Set<String> savedComponents(Issue issue) {
		java.util.Set<String> out = new java.util.HashSet<>();
		if (issue.getIssueComponentsList() != null) {
			for (Issue c : issue.getIssueComponentsList()) {
				out.add(norm(c.getStructure_id()) + "|" + c.getComponent());
			}
		}
		return out;
	}

	/**
	 * Fills issueFileNames / issue_file_types / issue_file_ids from files_json (one entry per issueFiles
	 * part, same order). A newly uploaded file keeps the name it was uploaded with, without any path.
	 */
	private static void applyFilesJson(Issue obj) throws Exception {
		if (StringUtils.isEmpty(obj.getFiles_json())) {
			return;
		}
		List<java.util.Map<String, String>> rows = new com.fasterxml.jackson.databind.ObjectMapper().readValue(
				obj.getFiles_json(), new com.fasterxml.jackson.core.type.TypeReference<List<java.util.Map<String, String>>>() {
				});
		String[] names = new String[rows.size()];
		String[] types = new String[rows.size()];
		String[] ids = new String[rows.size()];
		for (int i = 0; i < rows.size(); i++) {
			names[i] = rows.get(i).get("file_name");
			types[i] = rows.get(i).get("issue_file_type");
			ids[i] = rows.get(i).get("issue_file_id");
			MultipartFile file = obj.getIssueFiles() != null && obj.getIssueFiles().length > i ? obj.getIssueFiles()[i] : null;
			if (file != null && !file.isEmpty() && !StringUtils.isEmpty(file.getOriginalFilename())) {
				String original = file.getOriginalFilename();
				names[i] = original.substring(Math.max(original.lastIndexOf('/'), original.lastIndexOf('\\')) + 1);
			}
		}
		obj.setIssueFileNames(names);
		obj.setIssue_file_types(types);
		obj.setIssue_file_ids(ids);
	}

	/** Non-blank, trimmed, distinct structure types. */
	private static List<String> cleanTypes(String[] types) {
		List<String> out = new java.util.ArrayList<>();
		if (types == null)
			return out;
		for (String t : types) {
			if (t != null && !t.trim().isEmpty() && !out.contains(t.trim()))
				out.add(t.trim());
		}
		return out;
	}

	private static java.util.Set<String> structureTypesOf(Issue obj) throws Exception {
		String[] types = StringUtils.isEmpty(obj.getStructure_types_json()) ? new String[0]
				: new com.fasterxml.jackson.databind.ObjectMapper().readValue(obj.getStructure_types_json(), String[].class);
		return new java.util.HashSet<>(cleanTypes(types));
	}

	private static java.util.Set<String> savedStructureTypes(Issue issue) {
		java.util.Set<String> out = new java.util.HashSet<>();
		if (issue.getIssueStructureTypesList() != null) {
			for (Issue t : issue.getIssueStructureTypesList()) {
				out.addAll(cleanTypes(new String[] { t.getStructure_type() }));
			}
		}
		return out;
	}

	/** Numeric structure ids only - anything else is dropped, so it never reaches the SQL. */
	private static List<Integer> toStructureIds(String[] ids) {
		List<Integer> out = new java.util.ArrayList<>();
		if (ids == null)
			return out;
		for (String id : ids) {
			if (id != null && id.trim().matches("\\d+") && !out.contains(Integer.valueOf(id.trim())))
				out.add(Integer.valueOf(id.trim()));
		}
		return out;
	}

	/**
	 * Replaces the issue's selected structure types/structures/components
	 * (issue_structure_type / issue_structure / issue_component) with what the form
	 * sent in structure_types_json / structure_ids_json / components_json. A
	 * structure is kept only if its type is selected (when any type is), and a
	 * component only if its structure is selected.
	 */
	private void saveIssueStructures(Issue obj, NamedParameterJdbcTemplate template) throws Exception {
		com.fasterxml.jackson.databind.ObjectMapper mapper = new com.fasterxml.jackson.databind.ObjectMapper();
		List<String> structureTypes = new java.util.ArrayList<>(structureTypesOf(obj));
		String[] ids = StringUtils.isEmpty(obj.getStructure_ids_json()) ? new String[0]
				: mapper.readValue(obj.getStructure_ids_json(), String[].class);
		List<Integer> structureIds = toStructureIds(ids);
		if (!structureTypes.isEmpty() && !structureIds.isEmpty()) {
			structureIds = template.queryForList(
					"SELECT structure_id FROM structure WHERE structure_id IN (:ids) AND structure_type_fk IN (:types) ORDER BY structure_id",
					new MapSqlParameterSource("ids", structureIds).addValue("types", structureTypes), Integer.class);
		}

		List<java.util.Map<String, String>> components = StringUtils.isEmpty(obj.getComponents_json())
				? List.of()
				: mapper.readValue(obj.getComponents_json(),
						new com.fasterxml.jackson.core.type.TypeReference<List<java.util.Map<String, String>>>() {
						});

		MapSqlParameterSource issueParam = new MapSqlParameterSource("issue_id", Integer.parseInt(obj.getIssue_id()));
		template.update("DELETE FROM issue_component WHERE issue_id_fk = :issue_id", issueParam);
		template.update("DELETE FROM issue_structure WHERE issue_id_fk = :issue_id", issueParam);
		template.update("DELETE FROM issue_structure_type WHERE issue_id_fk = :issue_id", issueParam);

		for (String structureType : structureTypes) {
			template.update(
					"INSERT INTO issue_structure_type (issue_id_fk, structure_type_fk, created_date) "
							+ "VALUES (:issue_id, :structure_type, CURRENT_TIMESTAMP) ON CONFLICT DO NOTHING",
					new MapSqlParameterSource("issue_id", Integer.parseInt(obj.getIssue_id()))
							.addValue("structure_type", structureType));
		}

		for (Integer structureId : structureIds) {
			template.update(
					"INSERT INTO issue_structure (issue_id_fk, structure_id_fk, created_date) "
							+ "VALUES (:issue_id, :structure_id, CURRENT_TIMESTAMP) ON CONFLICT DO NOTHING",
					new MapSqlParameterSource("issue_id", Integer.parseInt(obj.getIssue_id()))
							.addValue("structure_id", structureId));
		}
		for (java.util.Map<String, String> c : components) {
			List<Integer> sid = toStructureIds(new String[] { c.get("structure_id") });
			String component = c.get("component");
			if (sid.isEmpty() || !structureIds.contains(sid.get(0)) || StringUtils.isEmpty(component))
				continue;
			template.update(
					"INSERT INTO issue_component (issue_id_fk, structure_id_fk, component, created_date) "
							+ "VALUES (:issue_id, :structure_id, :component, CURRENT_TIMESTAMP) ON CONFLICT DO NOTHING",
					new MapSqlParameterSource("issue_id", Integer.parseInt(obj.getIssue_id()))
							.addValue("structure_id", sid.get(0)).addValue("component", component));
		}
	}

	@Override
	public Boolean addIssue(Issue obj) throws Exception {

		boolean flag = false;

		try {

			NamedParameterJdbcTemplate template = new NamedParameterJdbcTemplate(jdbcTemplate.getDataSource());

			if (StringUtils.isEmpty(obj.getTitle())) {
				obj.setTitle(obj.getTitle1());
			}

			String insertIssueSql = """
					        INSERT INTO issue (
					            contract_id_fk,
					            project_id_fk,
					            title,
					            date,
					            location,
					            reported_by,
					            responsible_person,
					            priority_fk,
					            category_fk,
					            status_fk,
					            assigned_date,
					            corrective_measure,
					            resolved_date,
					            escalated_to,
					            remarks,
					            zonal_railway_fk,
					            other_organization,
					            other_org_resposible_person_name,
					            other_org_resposible_person_designation,
					            escalation_date,
					            created_by_user_id_fk,
					            created_date,
					            description,
					            la_id,
					            structure,
					            component,
					            impacted_chainage_from,
					            impacted_chainage_to
					        )
					        VALUES (
					            :contract_id_fk,
					            :project_id_fk,
					            :title,
					CAST(NULLIF(TRIM(:date), '') AS DATE),
					            :location,
					            :reported_by,
					            :responsible_person,
					            :priority_fk,
					            :category_fk,
					            :status_fk,
					CAST(NULLIF(TRIM(:assigned_date), '') AS DATE),
					            :corrective_measure,
					CAST(NULLIF(TRIM(:resolved_date), '') AS DATE),
					            :escalated_to,
					            :remarks,
					            :zonal_railway_fk,
					            :other_organization,
					            :other_org_resposible_person_name,
					            :other_org_resposible_person_designation,
					CAST(NULLIF(TRIM(:escalation_date), '') AS DATE),
					            :created_by_user_id_fk,
					            CURRENT_TIMESTAMP,
					            :description,
					            :la_id,
					            :structure,
					            :component,
					CAST(NULLIF(TRIM(:impacted_chainage_from), '') AS NUMERIC),
					CAST(NULLIF(TRIM(:impacted_chainage_to), '') AS NUMERIC)
					        )
					        RETURNING issue_id
					        """;

			BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(obj);

			Long issueId = template.queryForObject(insertIssueSql, paramSource, Long.class);

			if (issueId == null) {
				return false;
			}

			obj.setIssue_id(String.valueOf(issueId));
			flag = true;

			saveIssueStructures(obj, template);

			// ================= Save Files =================

			String fileSql = """
					INSERT INTO issue_files
					(file_name, issue_id_fk, issue_file_type_fk, created_date)
					VALUES
					(:file_name, :issue_id::INTEGER, :issue_file_type_fk, CURRENT_TIMESTAMP)
					""";

			applyFilesJson(obj);
			int arraySize = 0;


			if (obj.getIssueFileNames() != null) {
				obj.setIssueFileNames(CommonMethods.replaceEmptyByNullInSringArray(obj.getIssueFileNames()));

				arraySize = Math.max(arraySize, obj.getIssueFileNames().length);
			}

			if (obj.getIssue_file_types() != null) {
				obj.setIssue_file_types(CommonMethods.replaceEmptyByNullInSringArray(obj.getIssue_file_types()));

				arraySize = Math.max(arraySize, obj.getIssue_file_types().length);
			}

			for (int i = 0; i < arraySize; i++) {

				MultipartFile multipartFile = obj.getIssueFiles() != null && obj.getIssueFiles().length > i
						? obj.getIssueFiles()[i] : null;

				if (multipartFile != null && !multipartFile.isEmpty()) {

					String saveDirectory = CommonConstants2.ISSUE_FILE_SAVING_PATH + issueId + File.separator;

					String fileName = obj.getIssueFileNames()[i];

					FileUploads.singleFileSaving(multipartFile, saveDirectory, fileName);

					Issue fileObj = new Issue();

					fileObj.setIssue_id(String.valueOf(issueId));
					fileObj.setFile_name(fileName);

					if (obj.getIssue_file_types() != null && obj.getIssue_file_types().length > i) {

						fileObj.setIssue_file_type_fk(obj.getIssue_file_types()[i]);
					}

					BeanPropertySqlParameterSource fileSource = new BeanPropertySqlParameterSource(fileObj);

					template.update(fileSql, fileSource);
				}
			}

			// ================= Save History =================

			addIssueInHistory(obj, template);

		} catch (Exception e) {
			e.printStackTrace();
			throw new Exception(e);
		}

		return flag;
	}

	private boolean addIssueInHistory(Issue obj, NamedParameterJdbcTemplate template) throws Exception {
		boolean flag = false;
		try {

			// Action Taken is the history comment, unless updateIssue already set one.
			if (StringUtils.isEmpty(obj.getComment()) && !StringUtils.isEmpty(obj.getCorrective_measure())) {
				obj.setComment(obj.getCorrective_measure());
			}
			if (!StringUtils.isEmpty(obj.getRemarks_new())
					&& "Escalated".equalsIgnoreCase(obj.getExisting_status_fk())) {
				obj.setComment(obj.getRemarks_new());
			}
			// Who the issue is pending with after this change, by its (real) status.
			String status = obj.getStatus_fk();
			String pendingWith = null;
			if (CommonConstants.ISSUE_STATUS_ESCALATED.equals(status)) {
				pendingWith = obj.getEscalated_to();
			} else if (CommonConstants.ISSUE_STATUS_ASSIGNED.equals(status)) {
				pendingWith = obj.getResponsible_person();
			} else if (CommonConstants.ISSUE_STATUS_TO_BE_VERIFIED.equals(status)
					|| CommonConstants.ISSUE_STATUS_RAISED.equals(status)) {
				pendingWith = pendingBeforeAssignment(obj);
			}
			// Closed and Rejected: nobody.
			obj.setAssigned_person_user_id_fk(StringUtils.isEmpty(pendingWith) ? null : pendingWith.trim());

			// Stored for the Issue Log: an outside agency (Responsible Organization outside the project, while
			// Assigned / Escalated), otherwise the pending person's organisation and name.
			boolean withSomeone = CommonConstants.ISSUE_STATUS_ASSIGNED.equals(status)
					|| CommonConstants.ISSUE_STATUS_ESCALATED.equals(status);
			String agency = withSomeone ? externalAgency(obj.getOther_organization()) : null;
			if (agency != null) {
				obj.setWith_organization(agency);
				obj.setWith_person_name(StringUtils.isEmpty(obj.getOther_org_resposible_person_name()) ? null
						: obj.getOther_org_resposible_person_name().trim());
			} else {
				String[] snap = userSnapshot(obj.getAssigned_person_user_id_fk());
				obj.setWith_organization(snap[0]);
				obj.setWith_person_name(snap[1]);
			}
			// History records "Updated" when the status did not change; the issue's own status is put back below.
			String status_fk = obj.getStatus_fk();
			if (!StringUtils.isEmpty(obj.getStatus_fk()) && obj.getStatus_fk().equals(obj.getExisting_status_fk())) {
				obj.setStatus_fk("Updated");
			}
			/*
			 * if(!"Closed".equals(obj.getStatus_fk()) &&
			 * !StringUtils.isEmpty(obj.getResponsible_person()) &&
			 * obj.getResponsible_person().equals(obj.getExisting_responsible_person()) ) {
			 * obj.setStatus_fk("Updated"); }
			 */
			if ("Closed".equals(obj.getStatus_fk())) {
				// obj.setStatus_fk(obj.getStatus_fk());
				obj.setAssigned_person_user_id_fk(null);
			}
			String qry = "INSERT INTO issue_history(issue_id_fk,issue_status_fk,assigned_person_user_id_fk,comment,"
					+ "created_by,created_date,with_organization,with_person_name) VALUES "
					+ "(:issue_id::INTEGER,:status_fk,:assigned_person_user_id_fk,:comment,:created_by_user_id_fk,"
					+ "CURRENT_TIMESTAMP,:with_organization,:with_person_name)";
			BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(obj);
			int count = template.update(qry, paramSource);
			obj.setStatus_fk(status_fk);
			if (count > 0) {
				flag = true;
			}
		} catch (Exception e) {
			throw new Exception(e);
		}
		return flag;
	}

	/*public void sendEmailWithIssueStatusAlert(String issue_id, String issue_status, String reported_by_email_id,
			String existing_status_fk, String existing_responsible_person, String existing_escalated_to, String action,
			String Designation, String User) throws Exception {
	
		try {
	
			String emailsQry = "select p.project_name,i.issue_id,zonal_railway_fk,description,date,contractor_name,i.contract_id_fk,i.status_fk,i.reported_by,c.contract_short_name,c.contract_name,i.category_fk,i.priority_fk,i.title,i.location,i.corrective_measure,i.remarks,"
					+ "u2.designation as responsible_person_designation,u3.designation as escalated_to_designation,"
					+ "u2.email_id as responsible_person_email_id,u3.email_id as escalated_to_email_id,"
					+ "u4.email_id as contract_hod_email_id,u5.email_id as contract_dyhod_email_id,u5.user_name as dyhod_name,u4.user_name as hod_name, "
					+ "i.responsible_person as responsible_person_user_id,i.escalated_to as escalated_to_user_id,"
					+ "c.hod_user_id_fk as contract_hod_user_id,c.dy_hod_user_id_fk as contract_dyhod_user_id,"
					+ "u1.email_id as created_by_email_id,i.created_by_user_id_fk,other_org_resposible_person_name,other_org_resposible_person_designation,(select email_id from issue i\r\n"
					+ "\r\n" + "inner join (select contract_id_fk, department_id_fk,executive_user_id_fk,user_name,\r\n"
					+ "designation, department_fk,user_type_fk,user_role_name_fk,email_id from contract_executive a left join \"user\" b\r\n"
					+ "on a.executive_user_id_fk = b.user_id\r\n"
					+ "where department_fk not in('Fin','Plan')) m on m.contract_id_fk=i.contract_id_fk\r\n" + "\r\n"
					+ "where i.contract_id_fk = c.contract_id  and issue_id=" + issue_id
					+ "  and designation in('XEN') LIMIT 1) as aen_email,\r\n" + "\r\n"
					+ "(select  distinct  email_id from contract_"
					+ "executive c1\r\n" + "\r\n"
					+ "left join \"user\" u on u.user_id=c1.executive_user_id_fk\r\n" + "\r\n"
					+ "where user_id is not null and contract_id_fk=c.contract_id and designation like '%Project Engineer%' LIMIT 1)  as pe_email,\r\n"
					+ "	\r\n" + "\r\n" + "(select  email_id from issue i\r\n" + "\r\n"
					+ "inner join (select contract_id_fk, department_id_fk,executive_user_id_fk,user_name,\r\n"
					+ "designation, department_fk,user_type_fk,user_role_name_fk,email_id from contract_executive a left join \"user\" b\r\n"
					+ "on a.executive_user_id_fk = b.user_id\r\n"
					+ "where department_fk not in('Fin','Plan')) m on m.contract_id_fk=i.contract_id_fk\r\n" + "\r\n"
					+ "where i.contract_id_fk = c.contract_id  and issue_id= ?  and designation in('SSE') LIMIT 1) as sse_email,\r\n" + "(select user_name from issue i\r\n"
					+ "\r\n" + "inner join (select contract_id_fk, department_id_fk,executive_user_id_fk,user_name,\r\n"
					+ "designation, department_fk,user_type_fk,user_role_name_fk,email_id from contract_executive a left join \"user\" b\r\n"
					+ "on a.executive_user_id_fk = b.user_id\r\n"
					+ "where department_fk not in('Fin','Plan')) m on m.contract_id_fk=i.contract_id_fk\r\n" + "\r\n"
					+ "where i.contract_id_fk = c.contract_id  and issue_id=?  and designation in('XEN')LIMIT 1) as aen_name,\r\n" + "\r\n"
					+ "(select  distinct user_name from contract_executive c1\r\n" + "\r\n"
					+ "left join \"user\" u on u.user_id=c1.executive_user_id_fk\r\n" + "\r\n"
					+ "where user_id is not null and contract_id_fk=c.contract_id and designation like '%Project Engineer%' LIMIT 1) as pe_name,\r\n"
					+ "	\r\n" + "\r\n" + "(select user_name from issue i\r\n" + "\r\n"
					+ "inner join (select contract_id_fk, department_id_fk,executive_user_id_fk,user_name,\r\n"
					+ "designation, department_fk,user_type_fk,user_role_name_fk,email_id from contract_executive a left join \"user\" b\r\n"
					+ "on a.executive_user_id_fk = b.user_id\r\n"
					+ "where department_fk not in('Fin','Plan')) m on m.contract_id_fk=i.contract_id_fk\r\n" + "\r\n"
					+ "where i.contract_id_fk = c.contract_id  and issue_id= ?  and designation in('SSE') LIMIT 1) as sse_name,(select email_id from \"user\" where user_name=c1.contractor_name) as contractor_email,(select comment from issue_history where issue_id_fk=i.issue_id and comment is not null order by id desc\r\n"
					+ " LIMIT 1) as comment,    (\r\n" + "        SELECT email_id \r\n" + "        FROM issue i\r\n"
					+ "        INNER JOIN (\r\n" + "            SELECT \r\n" + "                contract_id_fk, \r\n"
					+ "                department_id_fk, \r\n" + "                executive_user_id_fk, \r\n"
					+ "                user_name,\r\n" + "                designation, \r\n"
					+ "                department_fk, \r\n" + "                user_type_fk, \r\n"
					+ "                user_role_name_fk, \r\n" + "                email_id \r\n"
					+ "            FROM contract_executive a \r\n" + "            LEFT JOIN \"user\" b\r\n"
					+ "            ON a.executive_user_id_fk = b.user_id\r\n"
					+ "            WHERE department_fk NOT IN ('Fin', 'Plan')\r\n" + "        ) m \r\n"
					+ "        ON m.contract_id_fk = i.contract_id_fk\r\n"
					+ "        WHERE i.contract_id_fk = c.contract_id \r\n" + "        AND i.issue_id = ? \r\n"
					+ "        AND designation IN ('Asst. Manager')\r\n" + "   LIMIT 1 ) AS ass_email,\r\n" + "        (\r\n"
					+ "            SELECT user_name \r\n" + "            FROM issue i\r\n"
					+ "            INNER JOIN (\r\n" + "                SELECT \r\n"
					+ "                    contract_id_fk, \r\n" + "                    department_id_fk, \r\n"
					+ "                    executive_user_id_fk, \r\n" + "                    user_name,\r\n"
					+ "                    designation, \r\n" + "                    department_fk, \r\n"
					+ "                    user_type_fk, \r\n" + "                    user_role_name_fk, \r\n"
					+ "                    email_id \r\n" + "                FROM contract_executive a \r\n"
					+ "                LEFT JOIN \"user\" b\r\n"
					+ "                ON a.executive_user_id_fk = b.user_id\r\n"
					+ "                WHERE department_fk NOT IN ('Fin', 'Plan')\r\n" + "            ) m \r\n"
					+ "            ON m.contract_id_fk = i.contract_id_fk\r\n"
					+ "            WHERE i.contract_id_fk = c.contract_id \r\n"
					+ "            AND i.issue_id = ?  \r\n"
					+ "            AND designation IN ('Asst. Manager')\r\n" + "   LIMIT 1 ) AS ass_name,\r\n" + "    \r\n"
					+ "        (\r\n" + "            SELECT  email_id \r\n" + "            FROM issue i\r\n"
					+ "            INNER JOIN (\r\n" + "                SELECT \r\n"
					+ "                    contract_id_fk, \r\n" + "                    department_id_fk, \r\n"
					+ "                    executive_user_id_fk, \r\n" + "                    user_name,\r\n"
					+ "                    designation, \r\n" + "                    department_fk, \r\n"
					+ "                    user_type_fk, \r\n" + "                    user_role_name_fk, \r\n"
					+ "                    email_id \r\n" + "                FROM contract_executive a \r\n"
					+ "                LEFT JOIN \"user\" b\r\n"
					+ "                ON a.executive_user_id_fk = b.user_id\r\n"
					+ "                WHERE department_fk NOT IN ('Fin', 'Plan')\r\n" + "            ) m \r\n"
					+ "            ON m.contract_id_fk = i.contract_id_fk\r\n"
					+ "            WHERE i.contract_id_fk = c.contract_id \r\n"
					+ "            AND i.issue_id = ? \r\n"
					+ "            AND designation IN ('Asst. Resident Engineer')\r\n" + "   LIMIT 1 ) AS assr_email,\r\n"
					+ "            (\r\n" + "                SELECT  user_name \r\n"
					+ "                FROM issue i\r\n" + "                INNER JOIN (\r\n"
					+ "                    SELECT \r\n" + "                        contract_id_fk, \r\n"
					+ "                        department_id_fk, \r\n"
					+ "                        executive_user_id_fk, \r\n" + "                        user_name,\r\n"
					+ "                        designation, \r\n" + "                        department_fk, \r\n"
					+ "                        user_type_fk, \r\n" + "                        user_role_name_fk, \r\n"
					+ "                        email_id \r\n" + "                    FROM contract_executive a \r\n"
					+ "                    LEFT JOIN \"user\" b\r\n"
					+ "                    ON a.executive_user_id_fk = b.user_id\r\n"
					+ "                    WHERE department_fk NOT IN ('Fin', 'Plan')\r\n" + "                ) m \r\n"
					+ "                ON m.contract_id_fk = i.contract_id_fk\r\n"
					+ "                WHERE i.contract_id_fk = c.contract_id \r\n"
					+ "                AND i.issue_id = ? \r\n"
					+ "                AND designation IN ('Asst. Resident Engineer')\r\n" + "  LIMIT 1  ) AS assr_name,\r\n"
					+ "    \r\n" + "            (\r\n" + "                SELECT  email_id \r\n"
					+ "                FROM issue i\r\n" + "                INNER JOIN (\r\n"
					+ "                    SELECT \r\n" + "                        contract_id_fk, \r\n"
					+ "                        department_id_fk, \r\n"
					+ "                        executive_user_id_fk, \r\n" + "                        user_name,\r\n"
					+ "                        designation, \r\n" + "                        department_fk, \r\n"
					+ "                        user_type_fk, \r\n" + "                        user_role_name_fk, \r\n"
					+ "                        email_id \r\n" + "                    FROM contract_executive a \r\n"
					+ "                    LEFT JOIN \"user\" b\r\n"
					+ "                    ON a.executive_user_id_fk = b.user_id\r\n"
					+ "                    WHERE department_fk NOT IN ('Fin', 'Plan')\r\n" + "                ) m \r\n"
					+ "                ON m.contract_id_fk = i.contract_id_fk\r\n"
					+ "                WHERE i.contract_id_fk = c.contract_id \r\n"
					+ "                AND i.issue_id = ? \r\n"
					+ "                AND designation IN ('Resident Engineer')\r\n" + "     LIMIT 1       ) AS rs_email,\r\n"
					+ "                (\r\n" + "                    SELECT  user_name \r\n"
					+ "                    FROM issue i\r\n" + "                    INNER JOIN (\r\n"
					+ "                        SELECT \r\n" + "                            contract_id_fk, \r\n"
					+ "                            department_id_fk, \r\n"
					+ "                            executive_user_id_fk, \r\n"
					+ "                            user_name,\r\n" + "                            designation, \r\n"
					+ "                            department_fk, \r\n"
					+ "                            user_type_fk, \r\n"
					+ "                            user_role_name_fk, \r\n"
					+ "                            email_id \r\n"
					+ "                        FROM contract_executive a \r\n"
					+ "                        LEFT JOIN \"user\" b\r\n"
					+ "                        ON a.executive_user_id_fk = b.user_id\r\n"
					+ "                        WHERE department_fk NOT IN ('Fin', 'Plan')\r\n"
					+ "                    ) m \r\n" + "                    ON m.contract_id_fk = i.contract_id_fk\r\n"
					+ "                    WHERE i.contract_id_fk = c.contract_id \r\n"
					+ "                    AND i.issue_id = ? \r\n"
					+ "                    AND designation IN ('Resident Engineer')\r\n" + "  LIMIT 1  ) AS rs_name,(\r\n"
					+ "                SELECT  email_id \r\n" + "                FROM issue i\r\n"
					+ "                INNER JOIN (\r\n" + "                    SELECT \r\n"
					+ "                        contract_id_fk, \r\n" + "                        department_id_fk, \r\n"
					+ "                        executive_user_id_fk, \r\n" + "                        user_name,\r\n"
					+ "                        designation, \r\n" + "                        department_fk, \r\n"
					+ "                        user_type_fk, \r\n" + "                        user_role_name_fk, \r\n"
					+ "                        email_id \r\n" + "                    FROM contract_executive a \r\n"
					+ "                    LEFT JOIN \"user\" b\r\n"
					+ "                    ON a.executive_user_id_fk = b.user_id\r\n"
					+ "                    WHERE department_fk NOT IN ('Fin', 'Plan')\r\n" + "                ) m \r\n"
					+ "                ON m.contract_id_fk = i.contract_id_fk\r\n"
					+ "                WHERE i.contract_id_fk = c.contract_id \r\n"
					+ "                AND i.issue_id = ? \r\n"
					+ "                AND designation IN ('Project Manager')\r\n" + "      LIMIT 1      ) AS pm_email,\r\n"
					+ "                (\r\n" + "                    SELECT  user_name \r\n"
					+ "                    FROM issue i\r\n" + "                    INNER JOIN (\r\n"
					+ "                        SELECT \r\n" + "                            contract_id_fk, \r\n"
					+ "                            department_id_fk, \r\n"
					+ "                            executive_user_id_fk, \r\n"
					+ "                            user_name,\r\n" + "                            designation, \r\n"
					+ "                            department_fk, \r\n"
					+ "                            user_type_fk, \r\n"
					+ "                            user_role_name_fk, \r\n"
					+ "                            email_id \r\n"
					+ "                        FROM contract_executive a \r\n"
					+ "                        LEFT JOIN \"user\" b\r\n"
					+ "                        ON a.executive_user_id_fk = b.user_id\r\n"
					+ "                        WHERE department_fk NOT IN ('Fin', 'Plan')\r\n"
					+ "                    ) m \r\n" + "                    ON m.contract_id_fk = i.contract_id_fk\r\n"
					+ "                    WHERE i.contract_id_fk = c.contract_id \r\n"
					+ "                    AND i.issue_id = ? \r\n"
					+ "                    AND designation IN ('Project Manager')\r\n" + "  LIMIT 1  ) AS pm_name,\r\n"
					+ "    \r\n" + "    \r\n" + " (\r\n" + "                SELECT  email_id \r\n"
					+ "                FROM issue i\r\n" + "                INNER JOIN (\r\n"
					+ "                    SELECT \r\n" + "                        contract_id_fk, \r\n"
					+ "                        department_id_fk, \r\n"
					+ "                        executive_user_id_fk, \r\n" + "                        user_name,\r\n"
					+ "                        designation, \r\n" + "                        department_fk, \r\n"
					+ "                        user_type_fk, \r\n" + "                        user_role_name_fk, \r\n"
					+ "                        email_id \r\n" + "                    FROM contract_executive a \r\n"
					+ "                    LEFT JOIN \"user\" b\r\n"
					+ "                    ON a.executive_user_id_fk = b.user_id\r\n"
					+ "                    WHERE department_fk NOT IN ('Fin', 'Plan')\r\n" + "                ) m \r\n"
					+ "                ON m.contract_id_fk = i.contract_id_fk\r\n"
					+ "                WHERE i.contract_id_fk = c.contract_id \r\n"
					+ "                AND i.issue_id = ? \r\n" + "                AND designation IN ('AEN')\r\n"
					+ "           LIMIT 1 ) AS ae_email,\r\n" + "                (\r\n"
					+ "                    SELECT  user_name \r\n" + "                    FROM issue i\r\n"
					+ "                    INNER JOIN (\r\n" + "                        SELECT \r\n"
					+ "                            contract_id_fk, \r\n"
					+ "                            department_id_fk, \r\n"
					+ "                            executive_user_id_fk, \r\n"
					+ "                            user_name,\r\n" + "                            designation, \r\n"
					+ "                            department_fk, \r\n"
					+ "                            user_type_fk, \r\n"
					+ "                            user_role_name_fk, \r\n"
					+ "                            email_id \r\n"
					+ "                        FROM contract_executive a \r\n"
					+ "                        LEFT JOIN \"user\" b\r\n"
					+ "                        ON a.executive_user_id_fk = b.user_id\r\n"
					+ "                        WHERE department_fk NOT IN ('Fin', 'Plan')\r\n"
					+ "                    ) m \r\n" + "                    ON m.contract_id_fk = i.contract_id_fk\r\n"
					+ "                    WHERE i.contract_id_fk = c.contract_id \r\n"
					+ "                    AND i.issue_id = ? \r\n"
					+ "                    AND designation IN ('AEN')\r\n" + "  LIMIT 1  ) AS ae_name,   \r\n" + "    \r\n"
					+ "    \r\n" + "   \r\n" + "   (\r\n" + "                   SELECT  email_id \r\n"
					+ "                   FROM issue i\r\n" + "                   INNER JOIN (\r\n"
					+ "                       SELECT \r\n" + "                           contract_id_fk, \r\n"
					+ "                           department_id_fk, \r\n"
					+ "                           executive_user_id_fk, \r\n"
					+ "                           user_name,\r\n" + "                           designation, \r\n"
					+ "                           department_fk, \r\n" + "                           user_type_fk, \r\n"
					+ "                           user_role_name_fk, \r\n" + "                           email_id \r\n"
					+ "                       FROM contract_executive a \r\n"
					+ "                       LEFT JOIN \"user\" b\r\n"
					+ "                       ON a.executive_user_id_fk = b.user_id\r\n"
					+ "                       WHERE department_fk NOT IN ('Fin', 'Plan')\r\n"
					+ "                   ) m \r\n" + "                   ON m.contract_id_fk = i.contract_id_fk\r\n"
					+ "                   WHERE i.contract_id_fk = c.contract_id \r\n"
					+ "                   AND i.issue_id = ? \r\n"
					+ "                   AND designation IN ('SPE')\r\n" + "            LIMIT 1   ) AS spe_email,\r\n"
					+ "                   (\r\n" + "                       SELECT user_name \r\n"
					+ "                       FROM issue i\r\n" + "                       INNER JOIN (\r\n"
					+ "                           SELECT \r\n" + "                               contract_id_fk, \r\n"
					+ "                               department_id_fk, \r\n"
					+ "                               executive_user_id_fk, \r\n"
					+ "                               user_name,\r\n"
					+ "                               designation, \r\n"
					+ "                               department_fk, \r\n"
					+ "                               user_type_fk, \r\n"
					+ "                               user_role_name_fk, \r\n"
					+ "                               email_id \r\n"
					+ "                           FROM contract_executive a \r\n"
					+ "                           LEFT JOIN \"user\" b\r\n"
					+ "                           ON a.executive_user_id_fk = b.user_id\r\n"
					+ "                           WHERE department_fk NOT IN ('Fin', 'Plan')\r\n"
					+ "                       ) m \r\n"
					+ "                       ON m.contract_id_fk = i.contract_id_fk\r\n"
					+ "                       WHERE i.contract_id_fk = c.contract_id \r\n"
					+ "                       AND i.issue_id = ? \r\n"
					+ "                       AND designation IN ('SPE')\r\n" + "  LIMIT 1  ) AS spe_name,   \r\n" + "    \r\n"
					+ "    \r\n" + "    \r\n" + "  (\r\n" + "                   SELECT  email_id \r\n"
					+ "                   FROM issue i\r\n" + "                   INNER JOIN (\r\n"
					+ "                       SELECT \r\n" + "                           contract_id_fk, \r\n"
					+ "                           department_id_fk, \r\n"
					+ "                           executive_user_id_fk, \r\n"
					+ "                           user_name,\r\n" + "                           designation, \r\n"
					+ "                           department_fk, \r\n" + "                           user_type_fk, \r\n"
					+ "                           user_role_name_fk, \r\n" + "                           email_id \r\n"
					+ "                       FROM contract_executive a \r\n"
					+ "                       LEFT JOIN \"user\" b\r\n"
					+ "                       ON a.executive_user_id_fk = b.user_id\r\n"
					+ "                       WHERE department_fk NOT IN ('Fin', 'Plan')\r\n"
					+ "                   ) m \r\n" + "                   ON m.contract_id_fk = i.contract_id_fk\r\n"
					+ "                   WHERE i.contract_id_fk = c.contract_id \r\n"
					+ "                   AND i.issue_id = ? \r\n"
					+ "                   AND designation IN ('PE')\r\n" + "       LIMIT 1        ) AS pe_email,\r\n"
					+ "                   (\r\n" + "                       SELECT user_name \r\n"
					+ "                       FROM issue i\r\n" + "                       INNER JOIN (\r\n"
					+ "                           SELECT \r\n" + "                               contract_id_fk, \r\n"
					+ "                               department_id_fk, \r\n"
					+ "                               executive_user_id_fk, \r\n"
					+ "                               user_name,\r\n"
					+ "                               designation, \r\n"
					+ "                               department_fk, \r\n"
					+ "                               user_type_fk, \r\n"
					+ "                               user_role_name_fk, \r\n"
					+ "                               email_id \r\n"
					+ "                           FROM contract_executive a \r\n"
					+ "                           LEFT JOIN \"user\" b\r\n"
					+ "                           ON a.executive_user_id_fk = b.user_id\r\n"
					+ "                           WHERE department_fk NOT IN ('Fin', 'Plan')\r\n"
					+ "                       ) m \r\n"
					+ "                       ON m.contract_id_fk = i.contract_id_fk\r\n"
					+ "                       WHERE i.contract_id_fk = c.contract_id \r\n"
					+ "                       AND i.issue_id = ? \r\n"
					+ "                       AND designation IN ('PE')\r\n" + " LIMIT 1   ) AS pe_name  " + "from issue i "
					+ "left outer join \"user\" u1 on i.created_by_user_id_fk = u1.user_id "
					+ "left outer join \"user\" u2 on i.responsible_person = u2.user_id "
					+ "left outer join \"user\" u3 on i.escalated_to = u3.user_id "
					+ "LEFT OUTER JOIN contract c ON i.contract_id_fk  = c.contract_id "
					+ "left outer join \"user\" u4 on c.hod_user_id_fk = u4.user_id "
					+ "left outer join \"user\" u5 on c.dy_hod_user_id_fk = u5.user_id "
					+ " left outer join contractor c1 on c1.contractor_id = c.contractor_id_fk "
					+ "left join project as p on p.project_id = i.project_id_fk \r\n" + "\r\n" + "where issue_id = ? ";
	
			Object[] pValues = new Object[] { issue_id };
	
			Issue iObj = (Issue) jdbcTemplate.queryForObject(emailsQry, pValues,
					new BeanPropertyRowMapper<Issue>(Issue.class));
			if (!StringUtils.isEmpty(iObj)) {
	
				*//*********************************************************************************************/

	/*
	//				NamedParameterJdbcTemplate template = new NamedParameterJdbcTemplate(jdbcTemplate.getDataSource());
	NamedParameterJdbcTemplate template =
	new NamedParameterJdbcTemplate(jdbcTemplate);
	
	MapSqlParameterSource params = new MapSqlParameterSource();
	params.addValue("issueId", issue_id);
	
	Issue issue = template.queryForObject(
	emailsQry,
	params,
	new BeanPropertyRowMapper<>(Issue.class));
	
	String issueMessageQry = "INSERT INTO messages (message,user_id_fk,redirect_url,created_date,message_type)"
	+ "VALUES" + "(:message,:user_id_fk,:redirect_url,CURRENT_TIMESTAMP,:message_type)";
	
	String isuue_status = null;
	if (!StringUtils.isEmpty(iObj.getStatus_fk())) {
	isuue_status = iObj.getStatus_fk().toLowerCase();
	}
	String message1 = "A new issue against " + iObj.getContract_id_fk() + " has been " + isuue_status
	+ " to you";
	
	String message2 = "An issue against " + iObj.getContract_id_fk() + " has been " + isuue_status;
	
	String message3 = "An issue against " + iObj.getContract_id_fk() + " has been ";
	
	if ("Assigned".equals(iObj.getStatus_fk()) && !StringUtils.isEmpty(iObj.getResponsible_person_user_id())
	&& !iObj.getResponsible_person_user_id().equals(existing_responsible_person)) {
	message3 = message3 + isuue_status;
	} else if ("Escalated".equals(iObj.getStatus_fk())
	&& !StringUtils.isEmpty(iObj.getResponsible_person_user_id())
	&& !Objects.equals(iObj.getEscalated_to_user_id(), existing_escalated_to)) {
	message3 = message3 + isuue_status;
	} else {
	message3 = message3 + "updated";
	}
	
	String hod_user_id = "", dy_hod_user_id = "", responsible_person_user_id = "",
	escalated_to_user_id = "", created_by_user_id = "";
	if ("Raised".equals(iObj.getStatus_fk())) {
	hod_user_id = iObj.getContract_hod_user_id();
	dy_hod_user_id = iObj.getContract_dyhod_user_id();
	created_by_user_id = iObj.getCreated_by_user_id_fk();
	} else if ("Assigned".equals(iObj.getStatus_fk())) {
	responsible_person_user_id = iObj.getResponsible_person_user_id();
	hod_user_id = iObj.getContract_hod_user_id();
	dy_hod_user_id = iObj.getContract_dyhod_user_id();
	} else if ("Escalated".equals(iObj.getStatus_fk())) {
	escalated_to_user_id = iObj.getEscalated_to_user_id();
	responsible_person_user_id = iObj.getResponsible_person_user_id();
	hod_user_id = iObj.getContract_hod_user_id();
	dy_hod_user_id = iObj.getContract_dyhod_user_id();
	} else if ("Closed".equals(iObj.getStatus_fk())) {
	hod_user_id = iObj.getContract_hod_user_id();
	dy_hod_user_id = iObj.getContract_dyhod_user_id();
	responsible_person_user_id = iObj.getResponsible_person_user_id();
	escalated_to_user_id = iObj.getEscalated_to_user_id();
	created_by_user_id = iObj.getCreated_by_user_id_fk();
	}
	String redirect_url = null;
	if ("Closed".equals(iObj.getStatus_fk())) {
	redirect_url = "/updateforms/issues/issuesform/" + iObj.getIssue_id();
	} else {
	redirect_url = "/updateforms/issues/issuesform/" + iObj.getIssue_id();
	}
	String message_type = "Issue";
	
	if (!StringUtils.isEmpty(iObj.getStatus_fk()) && "Raised".equals(iObj.getStatus_fk())
	&& !iObj.getStatus_fk().equals(existing_status_fk)) {
	if (!StringUtils.isEmpty(dy_hod_user_id)) {
	Messages msgObj = new Messages();
	msgObj.setUser_id_fk(dy_hod_user_id);
	msgObj.setMessage(message1);
	msgObj.setRedirect_url(redirect_url);
	msgObj.setMessage_type(message_type);
	BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(msgObj);
	template.update(issueMessageQry, paramSource);
	}
	if (!StringUtils.isEmpty(hod_user_id) && !(hod_user_id.equals(created_by_user_id))) {
	Messages msgObj = new Messages();
	msgObj.setUser_id_fk(hod_user_id);
	msgObj.setMessage(message2);
	msgObj.setRedirect_url(redirect_url);
	msgObj.setMessage_type(message_type);
	BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(msgObj);
	template.update(issueMessageQry, paramSource);
	}
	if (!StringUtils.isEmpty(created_by_user_id) && !(created_by_user_id.equals(dy_hod_user_id))) {
	Messages msgObj = new Messages();
	msgObj.setUser_id_fk(created_by_user_id);
	msgObj.setMessage(message2);
	msgObj.setRedirect_url(redirect_url);
	msgObj.setMessage_type(message_type);
	BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(msgObj);
	template.update(issueMessageQry, paramSource);
	}
	}
	if (!StringUtils.isEmpty(iObj.getStatus_fk()) && "Assigned".equals(iObj.getStatus_fk())
	&& !iObj.getStatus_fk().equals(existing_status_fk)) {
	if (!StringUtils.isEmpty(hod_user_id)) {
	Messages msgObj = new Messages();
	msgObj.setUser_id_fk(hod_user_id);
	msgObj.setMessage(message2);
	msgObj.setRedirect_url(redirect_url);
	msgObj.setMessage_type(message_type);
	BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(msgObj);
	template.update(issueMessageQry, paramSource);
	}
	if (!StringUtils.isEmpty(dy_hod_user_id)) {
	Messages msgObj = new Messages();
	msgObj.setUser_id_fk(dy_hod_user_id);
	msgObj.setMessage(message2);
	msgObj.setRedirect_url(redirect_url);
	msgObj.setMessage_type(message_type);
	BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(msgObj);
	template.update(issueMessageQry, paramSource);
	}
	if (!StringUtils.isEmpty(responsible_person_user_id)
	&& !(responsible_person_user_id.equals(dy_hod_user_id))) {
	Messages msgObj = new Messages();
	msgObj.setUser_id_fk(responsible_person_user_id);
	msgObj.setMessage(message1);
	msgObj.setRedirect_url(redirect_url);
	msgObj.setMessage_type(message_type);
	BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(msgObj);
	template.update(issueMessageQry, paramSource);
	}
	} else if (!StringUtils.isEmpty(iObj.getStatus_fk()) && "Assigned".equals(iObj.getStatus_fk())
	&& iObj.getStatus_fk().equals(existing_status_fk)
	&& !StringUtils.isEmpty(iObj.getResponsible_person_user_id())
	&& iObj.getResponsible_person_user_id().equals(existing_responsible_person)) {
	if (!StringUtils.isEmpty(responsible_person_user_id)) {
	Messages msgObj = new Messages();
	msgObj.setUser_id_fk(responsible_person_user_id);
	msgObj.setMessage(message3);
	msgObj.setRedirect_url(redirect_url);
	msgObj.setMessage_type(message_type);
	BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(msgObj);
	template.update(issueMessageQry, paramSource);
	}
	if (!StringUtils.isEmpty(hod_user_id)) {
	Messages msgObj = new Messages();
	msgObj.setUser_id_fk(hod_user_id);
	msgObj.setMessage(message3);
	msgObj.setRedirect_url(redirect_url);
	msgObj.setMessage_type(message_type);
	BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(msgObj);
	template.update(issueMessageQry, paramSource);
	}
	if (!StringUtils.isEmpty(dy_hod_user_id) && !(dy_hod_user_id.equals(responsible_person_user_id))) {
	Messages msgObj = new Messages();
	msgObj.setUser_id_fk(dy_hod_user_id);
	msgObj.setMessage(message3);
	msgObj.setRedirect_url(redirect_url);
	msgObj.setMessage_type(message_type);
	BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(msgObj);
	template.update(issueMessageQry, paramSource);
	}
	} else if (!StringUtils.isEmpty(iObj.getStatus_fk()) && "Assigned".equals(iObj.getStatus_fk())
	&& iObj.getStatus_fk().equals(existing_status_fk)
	&& !StringUtils.isEmpty(iObj.getResponsible_person_user_id())
	&& !iObj.getResponsible_person_user_id().equals(existing_responsible_person)) {
	if (!StringUtils.isEmpty(responsible_person_user_id)) {
	Messages msgObj = new Messages();
	msgObj.setUser_id_fk(responsible_person_user_id);
	msgObj.setMessage(message1);
	msgObj.setRedirect_url(redirect_url);
	msgObj.setMessage_type(message_type);
	BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(msgObj);
	template.update(issueMessageQry, paramSource);
	}
	if (!StringUtils.isEmpty(hod_user_id)) {
	Messages msgObj = new Messages();
	msgObj.setUser_id_fk(hod_user_id);
	msgObj.setMessage(message3);
	msgObj.setRedirect_url(redirect_url);
	msgObj.setMessage_type(message_type);
	BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(msgObj);
	template.update(issueMessageQry, paramSource);
	}
	if (!StringUtils.isEmpty(dy_hod_user_id) && !(dy_hod_user_id.equals(responsible_person_user_id))) {
	Messages msgObj = new Messages();
	msgObj.setUser_id_fk(dy_hod_user_id);
	msgObj.setMessage(message3);
	msgObj.setRedirect_url(redirect_url);
	msgObj.setMessage_type(message_type);
	BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(msgObj);
	template.update(issueMessageQry, paramSource);
	}
	}
	
	if (!StringUtils.isEmpty(iObj.getStatus_fk()) && "Escalated".equals(iObj.getStatus_fk())
	&& !iObj.getStatus_fk().equals(existing_status_fk)) {
	if (!StringUtils.isEmpty(escalated_to_user_id)) {
	Messages msgObj = new Messages();
	msgObj.setUser_id_fk(escalated_to_user_id);
	msgObj.setMessage(message1);
	msgObj.setRedirect_url(redirect_url);
	msgObj.setMessage_type(message_type);
	BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(msgObj);
	template.update(issueMessageQry, paramSource);
	}
	if (!StringUtils.isEmpty(responsible_person_user_id)) {
	Messages msgObj = new Messages();
	msgObj.setUser_id_fk(responsible_person_user_id);
	msgObj.setMessage(message2);
	msgObj.setRedirect_url(redirect_url);
	msgObj.setMessage_type(message_type);
	BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(msgObj);
	template.update(issueMessageQry, paramSource);
	}
	if (!StringUtils.isEmpty(hod_user_id) && !(hod_user_id.equals(escalated_to_user_id))) {
	Messages msgObj = new Messages();
	msgObj.setUser_id_fk(hod_user_id);
	msgObj.setMessage(message2);
	msgObj.setRedirect_url(redirect_url);
	msgObj.setMessage_type(message_type);
	BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(msgObj);
	template.update(issueMessageQry, paramSource);
	}
	if (!StringUtils.isEmpty(dy_hod_user_id) && !(dy_hod_user_id.equals(responsible_person_user_id))) {
	Messages msgObj = new Messages();
	msgObj.setUser_id_fk(dy_hod_user_id);
	msgObj.setMessage(message2);
	msgObj.setRedirect_url(redirect_url);
	msgObj.setMessage_type(message_type);
	BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(msgObj);
	template.update(issueMessageQry, paramSource);
	}
	} else if (!StringUtils.isEmpty(iObj.getStatus_fk()) && "Escalated".equals(iObj.getStatus_fk())
	&& iObj.getStatus_fk().equals(existing_status_fk)
	&& !StringUtils.isEmpty(iObj.getEscalated_to_user_id())
	&& !Objects.equals(iObj.getEscalated_to_user_id(), existing_escalated_to)) {
	if (!StringUtils.isEmpty(escalated_to_user_id)) {
	Messages msgObj = new Messages();
	msgObj.setUser_id_fk(escalated_to_user_id);
	msgObj.setMessage(message3);
	msgObj.setRedirect_url(redirect_url);
	msgObj.setMessage_type(message_type);
	BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(msgObj);
	template.update(issueMessageQry, paramSource);
	}
	if (!StringUtils.isEmpty(responsible_person_user_id)) {
	Messages msgObj = new Messages();
	msgObj.setUser_id_fk(responsible_person_user_id);
	msgObj.setMessage(message3);
	msgObj.setRedirect_url(redirect_url);
	msgObj.setMessage_type(message_type);
	BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(msgObj);
	template.update(issueMessageQry, paramSource);
	}
	if (!StringUtils.isEmpty(hod_user_id) && !(hod_user_id.equals(escalated_to_user_id))) {
	Messages msgObj = new Messages();
	msgObj.setUser_id_fk(hod_user_id);
	msgObj.setMessage(message3);
	msgObj.setRedirect_url(redirect_url);
	msgObj.setMessage_type(message_type);
	BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(msgObj);
	template.update(issueMessageQry, paramSource);
	}
	if (!StringUtils.isEmpty(dy_hod_user_id) && !(dy_hod_user_id.equals(responsible_person_user_id))) {
	Messages msgObj = new Messages();
	msgObj.setUser_id_fk(dy_hod_user_id);
	msgObj.setMessage(message3);
	msgObj.setRedirect_url(redirect_url);
	msgObj.setMessage_type(message_type);
	BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(msgObj);
	template.update(issueMessageQry, paramSource);
	}
	} else if (!StringUtils.isEmpty(iObj.getStatus_fk()) && "Escalated".equals(iObj.getStatus_fk())
	&& iObj.getStatus_fk().equals(existing_status_fk)
	&& !StringUtils.isEmpty(iObj.getEscalated_to_user_id())
	&& !Objects.equals(iObj.getEscalated_to_user_id(), existing_escalated_to)) {
	if (!StringUtils.isEmpty(escalated_to_user_id)) {
	Messages msgObj = new Messages();
	msgObj.setUser_id_fk(escalated_to_user_id);
	msgObj.setMessage(message1);
	msgObj.setRedirect_url(redirect_url);
	msgObj.setMessage_type(message_type);
	BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(msgObj);
	template.update(issueMessageQry, paramSource);
	}
	if (!StringUtils.isEmpty(responsible_person_user_id)) {
	Messages msgObj = new Messages();
	msgObj.setUser_id_fk(responsible_person_user_id);
	msgObj.setMessage(message3);
	msgObj.setRedirect_url(redirect_url);
	msgObj.setMessage_type(message_type);
	BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(msgObj);
	template.update(issueMessageQry, paramSource);
	}
	if (!StringUtils.isEmpty(hod_user_id) && !(hod_user_id.equals(escalated_to_user_id))) {
	Messages msgObj = new Messages();
	msgObj.setUser_id_fk(hod_user_id);
	msgObj.setMessage(message3);
	msgObj.setRedirect_url(redirect_url);
	msgObj.setMessage_type(message_type);
	BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(msgObj);
	template.update(issueMessageQry, paramSource);
	}
	if (!StringUtils.isEmpty(dy_hod_user_id) && !(dy_hod_user_id.equals(responsible_person_user_id))) {
	Messages msgObj = new Messages();
	msgObj.setUser_id_fk(dy_hod_user_id);
	msgObj.setMessage(message3);
	msgObj.setRedirect_url(redirect_url);
	msgObj.setMessage_type(message_type);
	BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(msgObj);
	template.update(issueMessageQry, paramSource);
	}
	}
	
	if (!StringUtils.isEmpty(iObj.getStatus_fk()) && "Closed".equals(iObj.getStatus_fk())
	&& !iObj.getStatus_fk().equals(existing_status_fk)) {
	if (!StringUtils.isEmpty(hod_user_id) && !(hod_user_id.equals(escalated_to_user_id))) {
	Messages msgObj = new Messages();
	msgObj.setUser_id_fk(hod_user_id);
	msgObj.setMessage(message2);
	msgObj.setRedirect_url(redirect_url);
	msgObj.setMessage_type(message_type);
	BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(msgObj);
	template.update(issueMessageQry, paramSource);
	}
	if (!StringUtils.isEmpty(dy_hod_user_id) && !(dy_hod_user_id.equals(responsible_person_user_id))) {
	Messages msgObj = new Messages();
	msgObj.setUser_id_fk(dy_hod_user_id);
	msgObj.setMessage(message2);
	msgObj.setRedirect_url(redirect_url);
	msgObj.setMessage_type(message_type);
	BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(msgObj);
	template.update(issueMessageQry, paramSource);
	}
	if (!StringUtils.isEmpty(responsible_person_user_id)) {
	Messages msgObj = new Messages();
	msgObj.setUser_id_fk(responsible_person_user_id);
	msgObj.setMessage(message2);
	msgObj.setRedirect_url(redirect_url);
	msgObj.setMessage_type(message_type);
	BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(msgObj);
	template.update(issueMessageQry, paramSource);
	}
	if (!StringUtils.isEmpty(escalated_to_user_id)) {
	Messages msgObj = new Messages();
	msgObj.setUser_id_fk(escalated_to_user_id);
	msgObj.setMessage(message2);
	msgObj.setRedirect_url(redirect_url);
	msgObj.setMessage_type(message_type);
	BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(msgObj);
	template.update(issueMessageQry, paramSource);
	}
	if (!StringUtils.isEmpty(created_by_user_id)) {
	Messages msgObj = new Messages();
	msgObj.setUser_id_fk(created_by_user_id);
	msgObj.setMessage(message2);
	msgObj.setRedirect_url(redirect_url);
	msgObj.setMessage_type(message_type);
	BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(msgObj);
	template.update(issueMessageQry, paramSource);
	}
	}
	
	*//*********************************************************************************************//*
																										String mailTo = "";
																										String mailCC = "";
																										String mailBodyHeader = "";
																										
																										if ("Raised".equals(iObj.getStatus_fk())) {
																										if (!StringUtils.isEmpty(iObj.getContract_dyhod_email_id())) {
																										mailTo = mailTo + iObj.getContract_dyhod_email_id() + ",";
																										}
																										if (!StringUtils.isEmpty(reported_by_email_id)) {
																										mailCC = mailCC + reported_by_email_id + ",";
																										}
																										if (!StringUtils.isEmpty(iObj.getContract_hod_email_id())) {
																										mailCC = mailCC + iObj.getContract_hod_email_id() + ",";
																										}
																										} else if ("Assigned".equals(iObj.getStatus_fk())) {
																										if (!StringUtils.isEmpty(iObj.getResponsible_person_email_id())) {
																										mailTo = mailTo + iObj.getResponsible_person_email_id() + ",";
																										}
																										if (!StringUtils.isEmpty(iObj.getContract_hod_email_id())) {
																										mailCC = mailCC + iObj.getContract_hod_email_id() + ",";
																										}
																										if (!StringUtils.isEmpty(iObj.getContract_dyhod_email_id())) {
																										mailCC = mailCC + iObj.getContract_dyhod_email_id() + ",";
																										}
																										} else if ("Escalated".equals(iObj.getStatus_fk())) {
																										if (!StringUtils.isEmpty(iObj.getEscalated_to_email_id())) {
																										mailTo = mailTo + iObj.getEscalated_to_email_id() + ",";
																										}
																										if (!StringUtils.isEmpty(iObj.getResponsible_person_email_id())) {
																										mailCC = mailCC + iObj.getResponsible_person_email_id() + ",";
																										}
																										if (!StringUtils.isEmpty(iObj.getContract_hod_email_id())) {
																										mailCC = mailCC + iObj.getContract_hod_email_id() + ",";
																										}
																										if (!StringUtils.isEmpty(iObj.getContract_dyhod_email_id())) {
																										mailCC = mailCC + iObj.getContract_dyhod_email_id() + ",";
																										}
																										} else if ("Closed".equals(iObj.getStatus_fk())) {
																										if (!StringUtils.isEmpty(iObj.getContract_hod_email_id())) {
																										mailTo = mailTo + iObj.getContract_hod_email_id() + ",";
																										}
																										if (!StringUtils.isEmpty(iObj.getContract_dyhod_email_id())) {
																										mailCC = mailCC + iObj.getContract_dyhod_email_id() + ",";
																										}
																										if (!StringUtils.isEmpty(iObj.getEscalated_to_email_id())) {
																										mailCC = mailCC + iObj.getEscalated_to_email_id() + ",";
																										}
																										if (!StringUtils.isEmpty(iObj.getResponsible_person_email_id())) {
																										mailCC = mailCC + iObj.getResponsible_person_email_id() + ",";
																										}
																										if (!StringUtils.isEmpty(iObj.getCreated_by_email_id())) {
																										mailCC = mailCC + iObj.getCreated_by_email_id() + ",";
																										}
																										}
																										
																										if (!StringUtils.isEmpty(iObj.getStatus_fk()) && !iObj.getStatus_fk().equals(existing_status_fk)
																										&& !iObj.getStatus_fk().equals("Closed")) {
																										mailBodyHeader = mailBodyHeader + "A new ";
																										} else {
																										mailBodyHeader = mailBodyHeader + "An ";
																										}
																										mailBodyHeader = mailBodyHeader + "issue against ";
																										
																										if (!StringUtils.isEmpty(iObj.getContract_id_fk())) {
																										mailBodyHeader = mailBodyHeader + iObj.getContract_id_fk();
																										}
																										mailBodyHeader = mailBodyHeader + " has been ";
																										
																										if (!StringUtils.isEmpty(iObj.getStatus_fk()) && !StringUtils.isEmpty(existing_status_fk)
																										&& iObj.getStatus_fk().equals(existing_status_fk)) {
																										if ("Assigned".equals(iObj.getStatus_fk())
																										&& !StringUtils.isEmpty(iObj.getResponsible_person_user_id())
																										&& !iObj.getResponsible_person_user_id().equals(existing_responsible_person)) {
																										mailBodyHeader = mailBodyHeader + isuue_status;
																										} else if ("Escalated".equals(iObj.getStatus_fk())
																										&& !StringUtils.isEmpty(iObj.getResponsible_person_user_id())
																										&& !Objects.equals(iObj.getEscalated_to_user_id(), existing_escalated_to)) {
																										mailBodyHeader = mailBodyHeader + isuue_status;
																										} else {
																										mailBodyHeader = mailBodyHeader + "updated ";
																										}
																										} else {
																										mailBodyHeader = mailBodyHeader + isuue_status;
																										if ("Assigned".equals(iObj.getStatus_fk()) || "Escalated".equals(iObj.getStatus_fk())) {
																										mailBodyHeader = mailBodyHeader + " to you ";
																										}
																										}
																										
																										String recipientName = iObj.getPe_name() + "," + iObj.getSse_name() + " and " + iObj.getAen_name();
																										
																										if (iObj.getPe_name() == null || iObj.getPe_name().isEmpty() || iObj.getSse_name() == null
																										|| iObj.getSse_name().isEmpty() || iObj.getAen_name() == null || iObj.getAen_name().isEmpty()) {
																										recipientName = iObj.getDyhod_name(); // Use Dyhod_name if any of the previous names are missing
																										mailTo = mailTo + iObj.getContract_dyhod_email_id() + ",";
																										}
																										
																										// Add names dynamically to recipientName string
																										if (iObj.getAss_name() != null && !iObj.getAss_name().isEmpty()) {
																										recipientName += ", " + iObj.getAss_name();
																										}
																										if (iObj.getAssr_name() != null && !iObj.getAssr_name().isEmpty()) {
																										recipientName += ", " + iObj.getAssr_name();
																										}
																										if (iObj.getRs_name() != null && !iObj.getRs_name().isEmpty()) {
																										recipientName += ", " + iObj.getRs_name();
																										}
																										if (iObj.getPm_name() != null && !iObj.getPm_name().isEmpty()) {
																										recipientName += ", " + iObj.getPm_name();
																										}
																										if (iObj.getAe_name() != null && !iObj.getAe_name().isEmpty()) {
																										recipientName += ", " + iObj.getAe_name();
																										}
																										if (iObj.getSpe_name() != null && !iObj.getSpe_name().isEmpty()) {
																										recipientName += ", " + iObj.getSpe_name();
																										}
																										
																										// Add emails to 'mailTo'
																										if (iObj.getPe_email() != null && !iObj.getPe_email().isEmpty()) {
																										mailTo = mailTo + iObj.getPe_email() + ",";
																										}
																										if (iObj.getAen_mail() != null && !iObj.getAen_mail().isEmpty()) {
																										mailTo = mailTo + iObj.getAen_mail() + ",";
																										}
																										if (iObj.getSse_email() != null && !iObj.getSse_email().isEmpty()) {
																										mailTo = mailTo + iObj.getSse_email() + ",";
																										}
																										if (iObj.getAss_email() != null && !iObj.getAss_email().isEmpty()) {
																										mailTo = mailTo + iObj.getAss_email() + ",";
																										}
																										if (iObj.getAssr_email() != null && !iObj.getAssr_email().isEmpty()) {
																										mailTo = mailTo + iObj.getAssr_email() + ",";
																										}
																										if (iObj.getRs_email() != null && !iObj.getRs_email().isEmpty()) {
																										mailTo = mailTo + iObj.getRs_email() + ",";
																										}
																										if (iObj.getPm_email() != null && !iObj.getPm_email().isEmpty()) {
																										mailTo = mailTo + iObj.getPm_email() + ",";
																										}
																										if (iObj.getAe_email() != null && !iObj.getAe_email().isEmpty()) {
																										mailTo = mailTo + iObj.getAe_email() + ",";
																										}
																										if (iObj.getSpe_email() != null && !iObj.getSpe_email().isEmpty()) {
																										mailTo = mailTo + iObj.getSpe_email() + ",";
																										}
																										
																										// Add DyHOD and Contractor to 'CC'
																										if (iObj.getContract_dyhod_email_id() != null && !iObj.getContract_dyhod_email_id().isEmpty()) {
																										mailCC = mailCC + iObj.getContract_dyhod_email_id() + ",";
																										}
																										if (iObj.getContractor_email() != null && !iObj.getContractor_email().isEmpty()) {
																										mailCC = mailCC + iObj.getContractor_email() + ",";
																										}
																										String currentDate = LocalDate.now().format(DateTimeFormatter.ofPattern("dd-MM-yyyy"));
																										iObj.setCurdate(currentDate);
																										
																										String header = "Dear " + recipientName + ",\r\n" + "\r\n"
																										+ "We would like to inform you that a new issue has been added to the SWR portal by "
																										+ iObj.getContractor_name() + ". Below are the details of the issue:\r\n" + "";
																										
																										if ("Raised".equals(iObj.getStatus_fk())) {
																										iObj.setMail_body_header(header);
																										iObj.setHod_name(recipientName);
																										}
																										
																										String emailSubject = "SWR Issue Notification - Issue ";
																										
																										if (!StringUtils.isEmpty(iObj.getStatus_fk()) && !StringUtils.isEmpty(existing_status_fk)
																										&& iObj.getStatus_fk().equals(existing_status_fk)) {
																										if ("Assigned".equals(iObj.getStatus_fk())
																										&& !StringUtils.isEmpty(iObj.getResponsible_person_user_id())
																										&& !iObj.getResponsible_person_user_id().equals(existing_responsible_person)) {
																										emailSubject = emailSubject + iObj.getStatus_fk();
																										} else if ("Escalated".equals(iObj.getStatus_fk())
																										&& !StringUtils.isEmpty(iObj.getResponsible_person_user_id())
																										&& !Objects.equals(iObj.getEscalated_to_user_id(), existing_escalated_to)) {
																										emailSubject = emailSubject + iObj.getStatus_fk();
																										} else if ("Closed".equals(iObj.getStatus_fk())) {
																										emailSubject = emailSubject + iObj.getStatus_fk();
																										} else {
																										emailSubject = emailSubject + "Updated";
																										}
																										} else {
																										emailSubject = emailSubject + issue_status;
																										}
																										
																										iObj.setAction("a new issue has been added");
																										iObj.setActionremarks("0");
																										
																										if ("Raised".equals(iObj.getStatus_fk()) && "1".equals(action)) {
																										if (!iObj.getStatus_fk().equals(iObj.getExisting_status_fk())) {
																										emailSubject = "SWR Issue Notification - Issue has Re-Opened";
																										iObj.setAction("issue has been Re-Opened by " + iObj.getContractor_name());
																										iObj.setActionremarks("1");
																										} else {
																										emailSubject = "SWR Issue Notification - Issue Updated";
																										iObj.setAction("issue has been updated by " + User + "(" + Designation + ")");
																										iObj.setActionremarks("0");
																										if (iObj.getContractor_email() != null && !iObj.getContractor_email().isEmpty()) {
																										mailTo = iObj.getContractor_email();
																										iObj.setHod_name(iObj.getContractor_name());
																										}
																										}
																										} else if ("Closed".equals(iObj.getStatus_fk()) && "1".equals(action)) {
																										
																										if (!iObj.getStatus_fk().equals(iObj.getExisting_status_fk())) {
																										iObj.setAction("an issue was closed by " + User + "(" + Designation + ")");
																										iObj.setActionremarks("1");
																										if (iObj.getContractor_email() != null && !iObj.getContractor_email().isEmpty()) {
																										mailTo = iObj.getContractor_email();
																										iObj.setHod_name(iObj.getContractor_name());
																										}
																										} else {
																										emailSubject = "SWR Issue Notification - Issue Updated";
																										iObj.setAction("issue has been updated by " + User + "(" + Designation + ")");
																										iObj.setActionremarks("0");
																										if (iObj.getContractor_email() != null && !iObj.getContractor_email().isEmpty()) {
																										mailTo = iObj.getContractor_email();
																										iObj.setHod_name(iObj.getContractor_name());
																										}
																										}
																										} else {
																										iObj.setAction("a new issue has been added to the SWR portal by " + iObj.getContractor_name());
																										iObj.setActionremarks("0");
																										}
																										
																										if (!StringUtils.isEmpty(mailTo)) {
																										mailTo = org.apache.commons.lang3.StringUtils.chop(mailTo);
																										}
																										
																										if (!StringUtils.isEmpty(mailCC)) {
																										mailCC = org.apache.commons.lang3.StringUtils.chop(mailCC);
																										}
																										
																										Mail mail = new Mail();
																										mail.setMailTo(mailTo);
																										mail.setMailCc(mailCC);
																										mail.setMailBcc(CommonConstants.BCC_MAIL);
																										mail.setMailSubject(emailSubject);
																										mail.setTemplateName("IssueStatusAlert.vm");
																										
																										System.out.println("========== MAIL DEBUG ==========");
																										System.out.println("MAIL TO   : " + mailTo);
																										System.out.println("MAIL CC   : " + mailCC);
																										System.out.println("MAIL BCC  : " + CommonConstants.BCC_MAIL);
																										System.out.println("SUBJECT   : " + emailSubject);
																										System.out.println("TEMPLATE  : " + "IssueStatusAlert.vm");
																										System.out.println("================================");
																										
																										System.out.println("========== MAIL DEBUG ==========");
																										System.out.println("MAIL TO   : " + mailTo);
																										System.out.println("MAIL CC   : " + mailCC);
																										System.out.println("MAIL BCC  : " + CommonConstants.BCC_MAIL);
																										System.out.println("SUBJECT   : " + emailSubject);
																										System.out.println("TEMPLATE  : " + "IssueStatusAlert.vm");
																										System.out.println("================================");
																										
																										SimpleDateFormat monthFormat = new SimpleDateFormat("dd-MMM-YYYY");
																										String today_date = monthFormat.format(new Date()).toUpperCase();
																										
																										SimpleDateFormat yearFormat = new SimpleDateFormat("YYYY");
																										String current_year = yearFormat.format(new Date()).toUpperCase();
																										
																										if (!StringUtils.isEmpty(mailTo)) {
																										logger.error("sendEmailWithIssueStatusAlert() >> Sending mail to " + mailTo + ": Start ");
																										logger.error("sendEmailWithIssueStatusAlert() >> Sending mail CC " + mailCC + ": Start ");
																										emailSender.sendEmailWithIssueStatusAlert(mail, iObj, today_date, current_year);
																										logger.error("sendEmailWithIssueStatusAlert() >> Sending mail to " + mailTo + ": end ");
																										logger.error("sendEmailWithIssueStatusAlert() >> Sending mail CC " + mailCC + ": end ");
																										}
																										}
																										} catch (Exception e) {
																										throw new Exception(e);
																										}
																										
																										}*/

	@Override
	public List<Issue> getActionTakens(Issue obj) throws Exception {
		System.out.println("IssueRepository.getActionTakens()");
		List<Issue> objsList = null;
		try {
			// created_by is the session user who saved the change; show their name (their id if the user no longer exists).
			// Issue Log: the stored status and who it was with. New rows store it; rows saved before this change
			// fall back to the stored pending user's organisation and name.
			String internalOrgs = CommonConstants.ISSUE_INTERNAL_ORGS.stream()
					.map(s -> "'" + s.replace("'", "''") + "'").collect(Collectors.joining(","));
			String qry = "select i.comment, i.created_by, TO_CHAR(i.created_date,'DD-MM-YYYY HH24:MI') as created_date, "
					+ "COALESCE(u.user_name, i.created_by) as user_name, "
					+ "i.issue_status_fk as history_status, i.assigned_person_user_id_fk, "
					+ "COALESCE(i.with_organization, k.contractor_specilization_fk) as with_organization, "
					+ "COALESCE(i.with_person_name, ap.user_name, i.assigned_person_user_id_fk) as with_person_name, "
					+ "(i.with_organization is not null and i.with_organization not in (" + internalOrgs + ")) as external_agency "
					+ "from issue_history i "
					+ "left join \"user\" u on u.user_id = i.created_by "
					+ "left join \"user\" ap on ap.user_id = i.assigned_person_user_id_fk "
					+ "left join contractor k on k.contractor_id = ap.organization "
					+ "where 0=0 ";
			int arraSize = 0;
			if (!StringUtils.isEmpty(obj.getIssue_id())) {
				qry = qry + "and issue_id_fk = ? ";
				arraSize++;
			}
			qry = qry + "order by i.created_date, i.id ";

			Object[] pValues = new Object[arraSize];
			int i = 0;
			if (!StringUtils.isEmpty(obj.getIssue_id())) {
				pValues[i++] = Integer.parseInt(obj.getIssue_id());
			}

			objsList = jdbcTemplate.query(qry, pValues, new BeanPropertyRowMapper<Issue>(Issue.class));
		} catch (Exception e) {
			throw new Exception(e);
		}
		return objsList;
	}

//	@Override
//	public Issue getIssue(Issue obj) throws Exception {
//		Issue iObj = null;
//		try {
//			String qry = "select issue_id,contract_id_fk,title,FORMAT(date,'dd-MM-yyyy') AS date,location,reported_by,responsible_person,c.department_fk,"
//					+ "priority_fk,category_fk,status_fk,corrective_measure,FORMAT(resolved_date,'dd-MM-yyyy') AS resolved_date,escalated_to,i.remarks,contract_name,c.contract_short_name,i.project_id_fk,project_name,i.zonal_railway_fk,r.railway_name,other_organization,"
//					+ "FORMAT(escalation_date,'dd-MM-yyyy') AS escalation_date,FORMAT(assigned_date,'dd-MM-yyyy') AS assigned_date, "
//					+ "u2.designation as responsible_person_designation,u3.designation as escalated_to_designation,"
//					+ "c.hod_user_id_fk,c.dy_hod_user_id_fk,i.status_fk as existing_status_fk,other_org_resposible_person_name,other_org_resposible_person_designation,description,structure,component,i.modified_by,i.modified_date  "
//					+ "from issue i " + "left outer join \"user\" u2 on i.responsible_person = u2.user_id "
//					+ "left outer join \"user\" u3 on i.escalated_to = u3.user_id "
//					+ "LEFT OUTER JOIN contract c ON i.contract_id_fk  = c.contract_id "
//					+ "LEFT OUTER JOIN department d ON c.department_fk  = d.department "
//					+ "LEFT OUTER JOIN project p ON c.project_id_fk  = p.project_id "
//					+ "LEFT OUTER JOIN railway r ON i.zonal_railway_fk  = r.railway_id " + "where issue_id = ? ";
//			int arrSize = 1;
////			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {
////				qry = qry + " and contract_id_fk = ?";
////				arrSize++;
////			}
////			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getPriority_fk())) {
////				qry = qry + " and priority_fk = ?";
////				arrSize++;
////			}
////			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getCategory_fk())) {
////				qry = qry + " and category_fk = ?";
////				arrSize++;
////			}
////			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStatus_fk())) {
////				qry = qry + " and status_fk = ?";
////				arrSize++;
////			}
//
//			Object[] pValues = new Object[arrSize];
//
//			int i = 0;
//			pValues[i++] = obj.getIssue_id();
////			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {
////				pValues[i++] = obj.getContract_id_fk();
////			}
////			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getPriority_fk())) {
////				pValues[i++] = obj.getPriority_fk();
////			}
////			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getCategory_fk())) {
////				pValues[i++] = obj.getCategory_fk();
////			}
////			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStatus_fk())) {
////				pValues[i++] = obj.getStatus_fk();
////			}
//
//			iObj = (Issue) jdbcTemplate.queryForObject(qry, pValues, new BeanPropertyRowMapper<Issue>(Issue.class));
//
//			if (!StringUtils.isEmpty(iObj)) {
//				String filesQry = "select file_name,issue_id_fk as issue_id,id as issue_file_id,issue_file_type_fk from issue_files where issue_id_fk = ? ";
//				List<Issue> objsList = jdbcTemplate.query(filesQry, new Object[] { obj.getIssue_id() },
//						new BeanPropertyRowMapper<Issue>(Issue.class));
//				if (!StringUtils.isEmpty(objsList)) {
//					iObj.setIssueFilesList(objsList);
//				}
//
//				String fileNamesQry = "select STRING_AGG(file_name,',') as attachments from issue_files where issue_id_fk = ? ";
//				Issue fileNames = jdbcTemplate.queryForObject(fileNamesQry, new Object[] { obj.getIssue_id() },
//						new BeanPropertyRowMapper<Issue>(Issue.class));
//				if (!StringUtils.isEmpty(fileNames)) {
//					iObj.setAttachments(fileNames.getAttachments());
//				}
//
//				if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getUser_id())) {
//					if (obj.getUser_id().equals(iObj.getResponsible_person())
//							|| obj.getUser_id().equals(iObj.getEscalated_to())
//							|| obj.getUser_id().equals(iObj.getHod_user_id_fk())
//							|| obj.getUser_id().equals(iObj.getDy_hod_user_id_fk())
//							|| obj.getUser_role_code().equals(CommonConstants.ROLE_CODE_IT_ADMIN)) {
//						iObj.setReadonlyForm(false);
//					} else {
//						iObj.setReadonlyForm(true);
//					}
//
//				}
//
//				if (!StringUtils.isEmpty(obj.getMessage_id())) {
//					NamedParameterJdbcTemplate template = new NamedParameterJdbcTemplate(jdbcTemplate.getDataSource());
//					String msgUpdateqry = "UPDATE messages SET read_time=CURRENT_TIMESTAMP where message_id = :message_id";
//
//					BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(obj);
//					template.update(msgUpdateqry, paramSource);
//				}
//
//			}
//		} catch (Exception e) {
//			throw new Exception(e);
//		}
//		return iObj;
//	}

	// ================= Verification =================
	// issues raised by Construction / Contractor users go to the contract's PMS Team Leader.
	// (PMS/PSSA/PMC), and on a contract without a Team Leader, go to the Dy. CE office:
	// the contract's Construction Site Office users, i.e. its Dy HOD and contract executives
	// (if the contract has none of them, any Construction Site Office user).
	 
	private static final String CONTRACTOR_ORGS_SQL = CommonConstants.ISSUE_PMS_TL_VERIFIES_FOR.stream()
	        .map(s -> "'" + s + "'").collect(Collectors.joining(","));
	 
	// ("vu" is always filtered to Construction Site Office users where this is used.)  - unchanged
	private static final String VERIFIER_FOR_CONTRACT = "(vu.user_id = c.dy_hod_user_id_fk "
	        + "or exists (select 1 from contract_executive ve where ve.contract_id_fk = c.contract_id "
	        + "and ve.executive_user_id_fk = vu.user_id) "
	        + "or not exists (select 1 from \"user\" du join contractor dk on dk.contractor_id = du.organization "
	        + "where dk.contractor_specilization_fk = '" + CommonConstants.ISSUE_VERIFIER_SPECIALIZATION + "' "
	        + "and (du.user_id = c.dy_hod_user_id_fk or exists (select 1 from contract_executive de "
	        + "where de.contract_id_fk = c.contract_id and de.executive_user_id_fk = du.user_id))))";
	 
	// Issue "i" of contract "c" goes to the PMS Team Leader.
	private static final String PMS_TL_CASE = "(coalesce(c.pms_tl_user_id_fk,'') <> '' and exists ("
	        + "select 1 from \"user\" cu join contractor ck on ck.contractor_id = cu.organization "
	        + "where cu.user_id = i.created_by_user_id_fk "
	        + "and ck.contractor_specilization_fk in (" + CONTRACTOR_ORGS_SQL + ")))";
	 
	// User "me.uid" is the Dy. CE office of contract "c".
	private static final String SITE_OFFICE_OF_CONTRACT = "exists (select 1 from \"user\" vu "
	        + "join contractor vk on vk.contractor_id = vu.organization "
	        + "where vu.user_id = me.uid and vk.contractor_specilization_fk = '"
	        + CommonConstants.ISSUE_VERIFIER_SPECIALIZATION + "' and " + VERIFIER_FOR_CONTRACT + ")";
	 
	// True when the user bound to the single "?" may verify issue "i" of contract "c".
	private static final String VERIFIER_CONDITION = "exists (select 1 from (select cast(? as varchar) as uid) me where "
	        + "(" + PMS_TL_CASE + " and c.pms_tl_user_id_fk = me.uid) "
	        + "or (not " + PMS_TL_CASE + " and " + SITE_OFFICE_OF_CONTRACT + "))";
	 
	// True when the user bound to the single "?" is the Dy. CE office of contract "c" (who may close).
	private static final String DY_CE_OFFICE_CONDITION =
	        "exists (select 1 from (select cast(? as varchar) as uid) me where " + SITE_OFFICE_OF_CONTRACT + ")";

    /** Issues raised by a Construction / Contractor / PMS-PSSA-PMC user must be verified first. */
    @Override
    public boolean needsVerification(String userId) throws Exception {
        if (StringUtils.isEmpty(userId)) {
            return false;
        }
        List<String> specs = CommonConstants.ISSUE_VERIFICATION_REQUIRED_FOR;
        String qry = "select count(*) from \"user\" u join contractor k on k.contractor_id = u.organization "
                + "where u.user_id = ? and k.contractor_specilization_fk in ("
                + String.join(",", java.util.Collections.nCopies(specs.size(), "?")) + ")";
        List<Object> params = new java.util.ArrayList<>();
        params.add(userId);
        params.addAll(specs);
        Integer count = jdbcTemplate.queryForObject(qry, Integer.class, params.toArray());
        return count != null && count > 0;
    }

    /** User ids who must verify an issue raised by creatorUserId on this contract. */
    @Override
    public List<String> getIssueVerifiers(String contractId, String creatorUserId) throws Exception {
        List<String> teamLeader = jdbcTemplate.queryForList(
                "select c.pms_tl_user_id_fk from contract c where c.contract_id = ? "
                        + "and coalesce(c.pms_tl_user_id_fk,'') <> '' and exists (select 1 from \"user\" cu "
                        + "join contractor ck on ck.contractor_id = cu.organization where cu.user_id = ? "
                        + "and ck.contractor_specilization_fk in (" + CONTRACTOR_ORGS_SQL + "))",
                String.class, contractId, creatorUserId);
        if (!teamLeader.isEmpty()) {
            return teamLeader;
        }
        // Otherwise the Dy. CE office (unchanged query).
        String qry = "select vu.user_id from \"user\" vu "
                + "join contractor vk on vk.contractor_id = vu.organization "
                + "left join contract c on c.contract_id = ? "
                + "where vk.contractor_specilization_fk = '" + CommonConstants.ISSUE_VERIFIER_SPECIALIZATION + "' and "
                + VERIFIER_FOR_CONTRACT + " order by vu.user_id";
        return jdbcTemplate.queryForList(qry, String.class, contractId);
    }

    @Override
    public boolean isIssueVerifier(String issueId, String userId) throws Exception {
        if (StringUtils.isEmpty(issueId) || StringUtils.isEmpty(userId)) {
            return false;
        }
        String qry = "select count(*) from issue i left join contract c on c.contract_id = i.contract_id_fk "
                + "where i.issue_id = ? and " + VERIFIER_CONDITION;
        Integer count = jdbcTemplate.queryForObject(qry, Integer.class, Integer.parseInt(issueId.trim()), userId);
        return count != null && count > 0;
    }

    /** True when the user is a Construction Site Office user and an executive of this issue's contract. */
    private boolean isSiteOfficeExecutive(String issueId, String userId) throws Exception {
        if (StringUtils.isEmpty(issueId) || StringUtils.isEmpty(userId)) {
            return false;
        }
        String qry = "select count(*) from issue i "
                + "join contract_executive ce on ce.contract_id_fk = i.contract_id_fk "
                + "join \"user\" u on u.user_id = ce.executive_user_id_fk "
                + "join contractor k on k.contractor_id = u.organization "
                + "where i.issue_id = ? and u.user_id = ? and k.contractor_specilization_fk = ?";
        Integer count = jdbcTemplate.queryForObject(qry, Integer.class, Integer.parseInt(issueId.trim()), userId,
                CommonConstants.ISSUE_VERIFIER_SPECIALIZATION);
        return count != null && count > 0;
    }

    // ================= New workflow: close, assign while raising, Assign / Escalate list =================

    /** True when the user is the Dy. CE office of this issue's contract (may close it). */
    @Override
    public boolean isDyCeOffice(String issueId, String userId) throws Exception {
        if (StringUtils.isEmpty(issueId) || StringUtils.isEmpty(userId)) {
            return false;
        }
        String qry = "select count(*) from issue i left join contract c on c.contract_id = i.contract_id_fk "
                + "where i.issue_id = ? and " + DY_CE_OFFICE_CONDITION;
        Integer count = jdbcTemplate.queryForObject(qry, Integer.class, Integer.parseInt(issueId.trim()), userId);
        return count != null && count > 0;
    }

    /** True when the user belongs to a Construction Site Office (Entry 3: assigns while raising). */
    @Override
    public boolean isSiteOfficeUser(String userId) throws Exception {
        if (StringUtils.isEmpty(userId)) {
            return false;
        }
        Integer count = jdbcTemplate.queryForObject(
                "select count(*) from \"user\" u join contractor k on k.contractor_id = u.organization "
                        + "where u.user_id = ? and k.contractor_specilization_fk = ?",
                Integer.class, userId, CommonConstants.ISSUE_VERIFIER_SPECIALIZATION);
        return count != null && count > 0;
    }

    // The people of a contract an issue can be assigned / escalated to. Five "?" = the contract id.
    private static final String HIERARCHY_IDS =
            "select c.hod_user_id_fk as uid from contract c where c.contract_id = ? "
            + "union select c.dy_hod_user_id_fk from contract c where c.contract_id = ? "
            + "union select c.pms_tl_user_id_fk from contract c where c.contract_id = ? "
            + "union select e.executive_user_id_fk from contract_executive e where e.contract_id_fk = ? "
            + "union select u.user_id from contract c join \"user\" u on u.organization = c.contractor_id_fk "
            + "where c.contract_id = ?";

    /** Assign / Escalate list: HOD, Dy HOD, PMS TL, contract executives, contractor users. No IT Admins. */
    @Override
    public List<Issue> getIssueHierarchyUsers(String contractId) throws Exception {
        if (StringUtils.isEmpty(contractId)) {
            return new java.util.ArrayList<>();
        }
        String qry = "select u.user_id as responsible_person_user_id, u.user_name as responsible_person, "
                + "u.designation as responsible_person_designation "
                + "from (" + HIERARCHY_IDS + ") h join \"user\" u on u.user_id = h.uid "
                + "where coalesce(u.user_role_name_fk,'') <> ? order by u.user_name";
        return jdbcTemplate.query(qry, new BeanPropertyRowMapper<>(Issue.class),
                contractId, contractId, contractId, contractId, contractId, CommonConstants.ROLE_NAME_IT_ADMIN);
    }

    /** True when the user is in the contract's Assign / Escalate list. */
    @Override
    public boolean isInIssueHierarchy(String contractId, String userId) throws Exception {
        if (StringUtils.isEmpty(contractId) || StringUtils.isEmpty(userId)) {
            return false;
        }
        String qry = "select count(*) from (" + HIERARCHY_IDS + ") h join \"user\" u on u.user_id = h.uid "
                + "where u.user_id = ? and coalesce(u.user_role_name_fk,'') <> ?";
        Integer count = jdbcTemplate.queryForObject(qry, Integer.class, contractId, contractId, contractId,
                contractId, contractId, userId.trim(), CommonConstants.ROLE_NAME_IT_ADMIN);
        return count != null && count > 0;
    }

    // ================= Issue history: who the issue is pending with =================

    /** Organisation (specialisation) and name of a user, stored on the history row for the Issue Log. */
    private String[] userSnapshot(String userId) {
        if (StringUtils.isEmpty(userId)) {
            return new String[] { null, null };
        }
        List<Map<String, Object>> rows = jdbcTemplate.queryForList(
                "SELECT k.contractor_specilization_fk AS org, u.user_name AS name FROM \"user\" u "
                        + "LEFT JOIN contractor k ON k.contractor_id = u.organization WHERE u.user_id = ?",
                userId.trim());
        if (rows.isEmpty()) {
            return new String[] { null, userId.trim() };
        }
        return new String[] { (String) rows.get(0).get("org"), (String) rows.get(0).get("name") };
    }

    /** The Responsible Organization when it is outside the project (without the "MRVC - " prefix), else null. */
    private static String externalAgency(String otherOrganization) {
        if (StringUtils.isEmpty(otherOrganization)) {
            return null;
        }
        String org = otherOrganization.trim();
        if (org.startsWith("MRVC - ")) {
            org = org.substring(7).trim();
        }
        return org.isEmpty() || CommonConstants.ISSUE_INTERNAL_ORGS.contains(org) ? null : org;
    }

    /** Before assignment. Raised: the creator (assigns it). To Be Verified: the PMS Team Leader for a
     *  contractor issue on a contract that has one, otherwise the contract's Dy HOD. */
    private String pendingBeforeAssignment(Issue obj) {
        if (StringUtils.isEmpty(obj.getIssue_id())) {
            return null;
        }
        List<Map<String, Object>> rows = jdbcTemplate.queryForList(
                "SELECT i.created_by_user_id_fk AS creator, c.dy_hod_user_id_fk AS dy_hod, "
                        + "CASE WHEN " + PMS_TL_CASE + " THEN c.pms_tl_user_id_fk END AS team_leader "
                        + "FROM issue i LEFT JOIN contract c ON c.contract_id = i.contract_id_fk WHERE i.issue_id = ?",
                Integer.parseInt(obj.getIssue_id().trim()));
        if (rows.isEmpty()) {
            return null;
        }
        Map<String, Object> r = rows.get(0);
        if (CommonConstants.ISSUE_STATUS_RAISED.equals(obj.getStatus_fk())) {
            return (String) r.get("creator");
        }
        return r.get("team_leader") != null ? (String) r.get("team_leader") : (String) r.get("dy_hod");
    }

    /**
     * Approve ("approve") -> Raised, or reject ("reject") -> Rejected, an issue that is "To Be Verified".
     * obj carries issue_id, verify_action, verification_remarks and the verifier in user_id.
     * Returns false when the issue is no longer waiting (already verified by someone else).
     */
    @Override
    public boolean verifyIssue(Issue obj) throws Exception {
        boolean approve = "approve".equalsIgnoreCase(obj.getVerify_action());
        String newStatus = approve ? CommonConstants.ISSUE_STATUS_RAISED : CommonConstants.ISSUE_STATUS_REJECTED;
        String remarks = StringUtils.isEmpty(obj.getVerification_remarks()) ? null : obj.getVerification_remarks().trim();
        int issueId = Integer.parseInt(obj.getIssue_id().trim());

        int count = jdbcTemplate.update(
                "UPDATE issue SET status_fk = ?, verified_by = ?, verified_date = CURRENT_TIMESTAMP, "
                        + "verification_remarks = ?, modified_by = ?, modified_date = CURRENT_TIMESTAMP "
                        + "WHERE issue_id = ? AND status_fk = ?",
                newStatus, obj.getUser_id(), remarks, obj.getUser_id(), issueId,
                CommonConstants.ISSUE_STATUS_TO_BE_VERIFIED);
        if (count == 0) {
            return false;
        }

        // After approval the creator assigns the issue, so it is pending with the creator; a rejected one with nobody.
        String pendingWith = null;
        String verifierLabel = "Construction Site Office";
        List<Map<String, Object>> rows = jdbcTemplate.queryForList(
                "SELECT i.created_by_user_id_fk, c.pms_tl_user_id_fk FROM issue i "
                        + "LEFT JOIN contract c ON c.contract_id = i.contract_id_fk WHERE i.issue_id = ?", issueId);
        if (!rows.isEmpty()) {
            Object teamLeader = rows.get(0).get("pms_tl_user_id_fk");
            if (teamLeader != null && obj.getUser_id().equals(teamLeader.toString().trim())) {
                verifierLabel = "PMS Team Leader";
            }
            Object creator = rows.get(0).get("created_by_user_id_fk");
            if (approve && creator != null) {
                pendingWith = creator.toString().trim();
            }
        }
        String comment = approve
                ? "Verified by " + verifierLabel + (remarks == null ? "" : ": " + remarks)
                : "Rejected by " + verifierLabel + ": " + remarks;
        if (comment.length() > 1000) {
            comment = comment.substring(0, 1000);
        }
        String[] snap = userSnapshot(pendingWith);   // the creator after approval; nobody after rejection
        jdbcTemplate.update(
                "INSERT INTO issue_history(issue_id_fk,issue_status_fk,assigned_person_user_id_fk,comment,created_by,"
                        + "created_date,with_organization,with_person_name) VALUES (?,?,?,?,?,CURRENT_TIMESTAMP,?,?)",
                issueId, newStatus, pendingWith, comment, obj.getUser_id(), snap[0], snap[1]);
        return true;
    }
	
	public Issue getIssue(Issue obj) throws Exception {
		System.out.println("IssueRepository.getIssue()");
		Issue iObj = null;

		try {

			String qry = """
					SELECT
					    i.issue_id,
					    i.contract_id_fk,
					    i.title,
					    TO_CHAR(i.date,'DD-MM-YYYY') AS date,
					    i.location,
					    i.reported_by,
					    i.created_by_user_id_fk,
					    i.responsible_person,
					    c.department_fk,
					    i.priority_fk,
					    i.category_fk,
					    i.status_fk,
					    i.corrective_measure,
					    TO_CHAR(i.resolved_date,'DD-MM-YYYY') AS resolved_date,
					    i.escalated_to,
					    i.remarks,
					    c.contract_name,
					    c.contract_short_name,
					    c.contract_type_fk,
					    i.project_id_fk,
					    p.project_name,
					    i.zonal_railway_fk,
					    r.railway_name,
					    i.other_organization,
					    TO_CHAR(i.escalation_date,'DD-MM-YYYY') AS escalation_date,
					    TO_CHAR(i.assigned_date,'DD-MM-YYYY') AS assigned_date,
					    u2.designation AS responsible_person_designation,
					    u3.designation AS escalated_to_designation,
					    c.hod_user_id_fk,
					    c.dy_hod_user_id_fk,
					    i.status_fk AS existing_status_fk,
					    i.other_org_resposible_person_name,
					    i.other_org_resposible_person_designation,
					    i.description,
					    i.structure,
					    i.component,
					    i.modified_by,
					    TO_CHAR(i.modified_date,'DD-MM-YYYY') AS modified_date,
					    i.impacted_chainage_from,
					    i.impacted_chainage_to,
					    i.verified_by,
					    u4.user_name AS verified_by_name,
                        TO_CHAR(i.verified_date,'DD-MM-YYYY HH24:MI') AS verified_date,
                        i.verification_remarks
					FROM issue i
					LEFT JOIN "user" u2 ON i.responsible_person = u2.user_id
					LEFT JOIN "user" u3 ON i.escalated_to = u3.user_id
					LEFT JOIN "user" u4 ON i.verified_by = u4.user_id
					LEFT JOIN contract c ON i.contract_id_fk = c.contract_id
					LEFT JOIN department d ON c.department_fk = d.department
					LEFT JOIN project p ON c.project_id_fk = p.project_id
					LEFT JOIN railway r ON i.zonal_railway_fk = r.railway_id
					WHERE i.issue_id = ?
					""";

			// issue_id is INTEGER in DB, so convert String -> Integer
			Object[] pValues = new Object[] { Integer.parseInt(obj.getIssue_id()) };

			iObj = jdbcTemplate.queryForObject(qry, pValues, new BeanPropertyRowMapper<>(Issue.class));

			if (iObj != null) {

				// ================= Files List =================

				String filesQry = """
						SELECT
						    file_name,
						    issue_id_fk AS issue_id,
						    id AS issue_file_id,
						    issue_file_type_fk
						FROM issue_files
						WHERE issue_id_fk = ?
						""";

				List<Issue> objsList = jdbcTemplate.query(filesQry,
						new Object[] { Integer.parseInt(obj.getIssue_id()) }, new BeanPropertyRowMapper<>(Issue.class));

				if (objsList != null && !objsList.isEmpty()) {
					iObj.setIssueFilesList(objsList);
				}

				// ================= Selected Structure Types / Structures / Components =================

				iObj.setIssueStructureTypesList(jdbcTemplate.query(
						"SELECT structure_type_fk AS structure_type FROM issue_structure_type "
								+ "WHERE issue_id_fk = ? ORDER BY structure_type_fk",
						new Object[] { Integer.parseInt(obj.getIssue_id()) }, new BeanPropertyRowMapper<>(Issue.class)));

				iObj.setIssueStructuresList(jdbcTemplate.query(
						"SELECT ist.structure_id_fk AS structure_id, s.structure, s.structure_type_fk AS structure_type "
								+ "FROM issue_structure ist JOIN structure s ON s.structure_id = ist.structure_id_fk "
								+ "WHERE ist.issue_id_fk = ? ORDER BY s.structure",
						new Object[] { Integer.parseInt(obj.getIssue_id()) }, new BeanPropertyRowMapper<>(Issue.class)));

				iObj.setIssueComponentsList(jdbcTemplate.query(
						"SELECT ic.structure_id_fk AS structure_id, s.structure, ic.component "
								+ "FROM issue_component ic JOIN structure s ON s.structure_id = ic.structure_id_fk "
								+ "WHERE ic.issue_id_fk = ? ORDER BY s.structure, ic.component",
						new Object[] { Integer.parseInt(obj.getIssue_id()) }, new BeanPropertyRowMapper<>(Issue.class)));

				// ================= Attachments String =================

				String fileNamesQry = """
						SELECT STRING_AGG(file_name, ',') AS attachments
						FROM issue_files
						WHERE issue_id_fk = ?
						""";

				Issue fileNames = jdbcTemplate.queryForObject(fileNamesQry,
						new Object[] { Integer.parseInt(obj.getIssue_id()) }, new BeanPropertyRowMapper<>(Issue.class));

				if (fileNames != null) {
					iObj.setAttachments(fileNames.getAttachments());
				}

				// ================= Readonly Logic =================

				boolean waitingOrRejected = CommonConstants.ISSUE_STATUS_TO_BE_VERIFIED.equals(iObj.getStatus_fk())
                        || CommonConstants.ISSUE_STATUS_REJECTED.equals(iObj.getStatus_fk());
				
				if(!StringUtils.isEmpty(obj.getUser_id()) && waitingOrRejected) {
                    // Before verification (and after a rejection) only the raiser, the verifier and IT Admin see the issue.
                    boolean creator = obj.getUser_id().equals(iObj.getCreated_by_user_id_fk());
                    boolean verifier = isIssueVerifier(obj.getIssue_id(), obj.getUser_id());
                    if (!creator && !verifier && !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
                        return null;
                    }
                    boolean toBeVerified = CommonConstants.ISSUE_STATUS_TO_BE_VERIFIED.equals(iObj.getStatus_fk());
                    iObj.setCanVerify(toBeVerified && verifier);
                    // While waiting, only the raiser may still correct it; a rejected issue is view-only for everyone.
                    iObj.setReadonlyForm(!(toBeVerified && creator));
				}
				else if (!StringUtils.isEmpty(obj.getUser_id())) {

					if (obj.getUser_id().equals(iObj.getCreated_by_user_id_fk())
							|| obj.getUser_id().equals(iObj.getResponsible_person())
							|| obj.getUser_id().equals(iObj.getEscalated_to())
							|| obj.getUser_id().equals(iObj.getHod_user_id_fk())
							|| obj.getUser_id().equals(iObj.getDy_hod_user_id_fk())
							|| CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())
							// Construction Site Office executives may edit only once the issue is assigned / escalated.
							|| (("Assigned".equals(iObj.getStatus_fk()) || "Escalated".equals(iObj.getStatus_fk()))
									&& isSiteOfficeExecutive(obj.getIssue_id(), obj.getUser_id()))) {

						iObj.setReadonlyForm(false);

					} else {
						iObj.setReadonlyForm(true);
					}

					// View-only users must still be allowed to see it by the Issues list rule
					// (management, creator, contract executive, FOB responsible person).
					if (iObj.isReadonlyForm() && !CommonConstants.USER_TYPE_MANAGEMENT.equals(obj.getUser_type())) {
						Integer visible = jdbcTemplate.queryForObject(
								"SELECT COUNT(*) FROM issue i WHERE i.issue_id = ? AND (i.created_by_user_id_fk = ? "
										+ "OR i.contract_id_fk IN (SELECT contract_id_fk FROM contract_executive WHERE executive_user_id_fk = ?) "
										+ "OR i.location IN (SELECT fob_id_fk FROM fob_contract_responsible_people WHERE responsible_people_id_fk = ?))",
								Integer.class, Integer.parseInt(obj.getIssue_id()), obj.getUser_id(), obj.getUser_id(),
								obj.getUser_id());
						if (visible == null || visible == 0) {
							return null;
						}
					}

					// New workflow: a closed issue is read-only except for IT Admin; the form shows only what
					// this user may do. (After the visibility check, so a closed issue stays visible to the
					// people who could open it before it was closed.)
					boolean itAdmin = CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code());
					String status = iObj.getStatus_fk();
					boolean closed = CommonConstants.ISSUE_STATUS_CLOSED.equals(status);
					if (closed && !itAdmin) {
						iObj.setReadonlyForm(true);
					}
					boolean editable = !iObj.isReadonlyForm();
					boolean creator = obj.getUser_id().equals(iObj.getCreated_by_user_id_fk());
					String holder = CommonConstants.ISSUE_STATUS_ESCALATED.equals(status) ? iObj.getEscalated_to()
							: iObj.getResponsible_person();
					boolean assignedOrEscalated = CommonConstants.ISSUE_STATUS_ASSIGNED.equals(status)
							|| CommonConstants.ISSUE_STATUS_ESCALATED.equals(status);
					iObj.setCanAssign(editable && (itAdmin || creator));
					iObj.setCanEscalate(editable && assignedOrEscalated && (itAdmin || obj.getUser_id().equals(holder)));
					iObj.setCanClose(editable && !closed && (itAdmin || isDyCeOffice(obj.getIssue_id(), obj.getUser_id())));
				}

				// ================= Mark Message Read =================

				if (!StringUtils.isEmpty(obj.getMessage_id())) {

					NamedParameterJdbcTemplate template = new NamedParameterJdbcTemplate(jdbcTemplate.getDataSource());

					String msgUpdateQry = "UPDATE messages SET read_time = CURRENT_TIMESTAMP WHERE message_id = :message_id";

					BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(obj);

					template.update(msgUpdateQry, paramSource);
				}
			}

		} catch (Exception e) {
			e.printStackTrace();
			throw new Exception(e);
		}

		return iObj;
	}

	@Override
	public boolean updateIssue(Issue obj) throws Exception {
		boolean flag = false;
		// TransactionDefinition def = new DefaultTransactionDefinition();
		// TransactionStatus status = transactionManager.getTransaction(def);
		try {
			Issue issue = getIssue(obj);
			// The form does not send the previous status; take it from the saved issue.
			if (StringUtils.isEmpty(obj.getExisting_status_fk()) && issue != null) {
				obj.setExisting_status_fk(issue.getStatus_fk());
			}
			// Status is required on Edit; if none is sent, keep the saved one rather than writing an empty status.
			if (StringUtils.isEmpty(obj.getStatus_fk()) && issue != null) {
				obj.setStatus_fk(issue.getStatus_fk());
			}
			String priority = obj.getPriority_fk();
			String status_fk = obj.getStatus_fk();

			obj.setStatus_fk("");
			obj.setPriority_fk("");

//			Issue issue = getIssue(obj);
			obj.setStatus_fk(status_fk);
			obj.setPriority_fk(priority);

			NamedParameterJdbcTemplate template = new NamedParameterJdbcTemplate(jdbcTemplate.getDataSource());
			String qry = """
					UPDATE issue SET
					    project_id_fk = :project_id_fk,
					    contract_id_fk = :contract_id_fk,
					    title = :title,
					    date = CAST(NULLIF(TRIM(:date), '') AS DATE),
					    location = :location,
					    reported_by = :reported_by,
					    responsible_person = :responsible_person,
					    priority_fk = :priority_fk,
					    category_fk = :category_fk,
					    status_fk = :status_fk,
					    corrective_measure = :corrective_measure,
					    resolved_date = CAST(NULLIF(TRIM(:resolved_date), '') AS DATE),
					    escalated_to = :escalated_to,
					    remarks = :remarks,
					    zonal_railway_fk = :zonal_railway_fk,
					    other_organization = :other_organization,
					    other_org_resposible_person_name = :other_org_resposible_person_name,
					    other_org_resposible_person_designation = :other_org_resposible_person_designation,
					    escalation_date = CAST(NULLIF(TRIM(:escalation_date), '') AS DATE),
					    assigned_date = CAST(NULLIF(TRIM(:assigned_date), '') AS DATE),
					    description = :description,
					    modified_by = :created_by_user_id_fk,
					    modified_date = CURRENT_TIMESTAMP,
					    structure = :structure,
					    component = :component,
					    impacted_chainage_from = CAST(NULLIF(TRIM(:impacted_chainage_from), '') AS NUMERIC),
					    impacted_chainage_to = CAST(NULLIF(TRIM(:impacted_chainage_to), '') AS NUMERIC)
					WHERE issue_id = CAST(:issue_id AS INTEGER)
					""";
			BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(obj);
			int count = template.update(qry, paramSource);
			if (count > 0) {
				flag = true;

				// Before the attachments block below, so a failure there can't skip it.
				saveIssueStructures(obj, template);

				applyFilesJson(obj);
				int arraySize = 0;
				if (!StringUtils.isEmpty(obj.getIssueFileNames()) && obj.getIssueFileNames().length > 0) {
					obj.setIssueFileNames(CommonMethods.replaceEmptyByNullInSringArray(obj.getIssueFileNames()));
					if (arraySize < obj.getIssueFileNames().length) {
						arraySize = obj.getIssueFileNames().length;
					}
				}

				if (!StringUtils.isEmpty(obj.getIssue_file_types()) && obj.getIssue_file_types().length > 0) {
					obj.setIssue_file_types(CommonMethods.replaceEmptyByNullInSringArray(obj.getIssue_file_types()));
					if (arraySize < obj.getIssue_file_types().length) {
						arraySize = obj.getIssue_file_types().length;
					}
				}

				if (!StringUtils.isEmpty(obj.getIssue_file_ids()) && obj.getIssue_file_ids().length > 0) {
					obj.setIssue_file_ids(CommonMethods.replaceEmptyByNullInSringArray(obj.getIssue_file_ids()));
					if (arraySize < obj.getIssue_file_ids().length) {
						arraySize = obj.getIssue_file_ids().length;
					}
				}

				// Attachment rows kept on the form; the ids are bound as numbers, never pasted into the SQL.
				List<Integer> keptFileIds = new java.util.ArrayList<>();
				if (obj.getIssue_file_ids() != null) {
					for (String id : obj.getIssue_file_ids()) {
						if (!StringUtils.isEmpty(id)) {
							keptFileIds.add(Integer.parseInt(id.trim()));
						}
					}
				}

				if (!keptFileIds.isEmpty()) {
					String deleteFilesQry = "DELETE FROM issue_files WHERE id NOT IN (:file_ids) AND issue_id_fk = :issue_id";
					template.update(deleteFilesQry, new MapSqlParameterSource("file_ids", keptFileIds)
							.addValue("issue_id", Integer.parseInt(obj.getIssue_id())));
				} else {
					String deleteFilesQry = "DELETE FROM issue_files WHERE issue_id_fk = :issue_id::INTEGER";
					Issue fileObj = new Issue();
					fileObj.setIssue_id(obj.getIssue_id());
					paramSource = new BeanPropertySqlParameterSource(fileObj);
					template.update(deleteFilesQry, paramSource);
				}

				String insertFileQry = """
						INSERT INTO issue_files
						(file_name, issue_id_fk, issue_file_type_fk, created_date)
						VALUES
						(:file_name, :issue_id::INTEGER, :issue_file_type_fk, CURRENT_TIMESTAMP)
						""";
				String updateFileQry = """
						UPDATE issue_files
						SET
						    file_name = :file_name,
						    issue_id_fk = CAST(:issue_id AS INTEGER),
						    issue_file_type_fk = :issue_file_type_fk
						WHERE id = :issue_file_id::INTEGER
						""";
				boolean newFileAdded = false;
				for (int i = 0; i < arraySize; i++) {
					MultipartFile multipartFile = null;

					if (obj.getIssueFiles() != null && obj.getIssueFiles().length > i) {

						multipartFile = obj.getIssueFiles()[i];
					}
					if ((null != multipartFile && !multipartFile.isEmpty())
							|| (obj.getIssueFileNames() != null && obj.getIssueFileNames().length > i
									&& !StringUtils.isEmpty(obj.getIssueFileNames()[i]))) {
						long fileLength = 0;

						if (multipartFile != null) {
							fileLength = multipartFile.getSize();
						}
						if (fileLength > 0) {
							newFileAdded = true;
						}
						String saveDirectory = CommonConstants2.ISSUE_FILE_SAVING_PATH + obj.getIssue_id()
								+ File.separator;
						String fileName = null;

						if (obj.getIssueFileNames() != null && obj.getIssueFileNames().length > i) {

							fileName = obj.getIssueFileNames()[i];
						}
						String issue_file_id = null;
						if (obj.getIssue_file_ids() != null && obj.getIssue_file_ids().length > i) {

							issue_file_id = obj.getIssue_file_ids()[i];
						}
						if (null != multipartFile && !multipartFile.isEmpty()) {
							FileUploads.singleFileSaving(multipartFile, saveDirectory, fileName);
						}
						Issue fileObj = new Issue();
						fileObj.setFile_name(fileName);
						if (obj.getIssue_file_types() != null && obj.getIssue_file_types().length > i) {

							fileObj.setIssue_file_type_fk(obj.getIssue_file_types()[i]);
						}
						// New attachment rows have no id yet - they go to the insert below.
						if (!StringUtils.isEmpty(issue_file_id)) {
							fileObj.setIssue_file_id(String.valueOf(Integer.parseInt(issue_file_id)));
						}
						fileObj.setIssue_id(obj.getIssue_id());
						paramSource = new BeanPropertySqlParameterSource(fileObj);
						if (!StringUtils.isEmpty(issue_file_id)) {
							template.update(updateFileQry, paramSource);
						} else {
							template.update(insertFileQry, paramSource);
						}
					}
				}

				FormHistory formHistory = new FormHistory();
				formHistory.setCreated_by_user_id_fk(obj.getCreated_by_user_id_fk());
				formHistory.setUser(obj.getDesignation() + " - " + obj.getUser_name());
				formHistory.setModule_name_fk("Issues");
				formHistory.setForm_name("Update Issue");
				formHistory.setForm_action_type("Update");
				formHistory.setForm_details("Updated issue: " + obj.getTitle());
				formHistory.setProject_id_fk(obj.getProject_id_fk());
				formHistory.setContract_id_fk(obj.getContract_id_fk());

				boolean history_flag = formsHistoryDao.saveFormHistory(formHistory);
				int count_old = 0, count_new = 0;
				String issue_id = obj.getIssue_id();
				String issue_status = obj.getStatus_fk();
				String existing_status_fk = issue.getStatus_fk();
				String reported_by_email_id = obj.getReported_by_email_id();
				String existing_responsible_person = issue.getResponsible_person();
				String existing_escalated_to = issue.getEscalated_to();
				if (!StringUtils.isEmpty(issue)) {
					issue.setDate(DateParser.parse(issue.getDate()));
					issue.setResolved_date(DateParser.parse(issue.getResolved_date()));
					issue.setEscalation_date(DateParser.parse(issue.getEscalation_date()));
					issue.setAssigned_date(DateParser.parse(issue.getAssigned_date()));
					count_old = issue.getIssueFilesList() == null ? 0 : issue.getIssueFilesList().size();
					count_new = obj.getIssueFileNames() != null ? obj.getIssueFileNames().length : 0;
					// Every field the form can change; a field that was cleared counts as a change too.
					List<String> changedFields = new java.util.ArrayList<>();
					if (changed(obj.getProject_id_fk(), issue.getProject_id_fk())) changedFields.add("Project");
					if (changed(obj.getContract_id_fk(), issue.getContract_id_fk())) changedFields.add("Contract");
					if (!structureTypesOf(obj).equals(savedStructureTypes(issue))) changedFields.add("Structure Type");
					if (!structureIdsOf(obj).equals(savedStructureIds(issue))) changedFields.add("Structure");
					if (!componentsOf(obj).equals(savedComponents(issue))) changedFields.add("Component");
					if (changed(obj.getCategory_fk(), issue.getCategory_fk())) changedFields.add("Issue Category");
					if (changed(obj.getTitle(), issue.getTitle())) changedFields.add("Short Description");
					if (changed(obj.getPriority_fk(), issue.getPriority_fk())) changedFields.add("Issue Priority");
					if (numberChanged(obj.getImpacted_chainage_from(), issue.getImpacted_chainage_from())) changedFields.add("Impacted Chainage From");
					if (numberChanged(obj.getImpacted_chainage_to(), issue.getImpacted_chainage_to())) changedFields.add("Impacted Chainage To");
					if (changed(obj.getDescription(), issue.getDescription())) changedFields.add("Description");
					if (changed(obj.getDate(), issue.getDate())) changedFields.add("Deadline");
					if (changed(obj.getLocation(), issue.getLocation())) changedFields.add("Location");
					if (changed(obj.getOther_organization(), issue.getOther_organization())) changedFields.add("Responsible Organization");
					if (changed(obj.getOther_org_resposible_person_name(), issue.getOther_org_resposible_person_name())) changedFields.add("Responsible Person Name");
					if (changed(obj.getOther_org_resposible_person_designation(), issue.getOther_org_resposible_person_designation())) changedFields.add("Responsible Person Designation");
					if (changed(obj.getReported_by(), issue.getReported_by())) changedFields.add("Reported by");
					if (changed(obj.getStatus_fk(), issue.getStatus_fk())) changedFields.add("Issue Status");
					if (changed(obj.getAssigned_date(), issue.getAssigned_date())) changedFields.add("Assigned Date");
					if (changed(obj.getResponsible_person(), issue.getResponsible_person())) changedFields.add("Responsible Person from SWR");
					if (changed(obj.getResolved_date(), issue.getResolved_date())) changedFields.add("Resolved Date");
					if (changed(obj.getEscalation_date(), issue.getEscalation_date())) changedFields.add("Escalated Date");
					if (changed(obj.getEscalated_to(), issue.getEscalated_to())) changedFields.add("Escalated To");
					if (newFileAdded || keptFileIds.size() != count_old) changedFields.add("Attachments");
					boolean actionChanged = changed(obj.getCorrective_measure(), issue.getCorrective_measure())
							&& !StringUtils.isEmpty(obj.getCorrective_measure());
					if (!actionChanged && changed(obj.getCorrective_measure(), issue.getCorrective_measure())) {
						changedFields.add("Action Taken"); // cleared
					}

					if (actionChanged || !changedFields.isEmpty()) {
						// The new Action Taken is the comment; otherwise the comment names what was changed.
						obj.setComment(actionChanged ? obj.getCorrective_measure()
								: "Updated: " + String.join(", ", changedFields));
						history_flag = addIssueInHistory(obj, template);
						/*sendEmailWithIssueStatusAlert(issue_id, issue_status, reported_by_email_id, existing_status_fk,
								existing_responsible_person, existing_escalated_to, "1", obj.getDesignation(),
								obj.getUser_name());*/
					}
				}
			}
			// transactionManager.commit(status);
		} catch (Exception e) {
			// transactionManager.rollback(status);
			throw new Exception(e);
		}
		return flag;
	}

	@Override
	@Transactional
	public boolean readIssueMessage(String message_id) throws Exception {
		boolean flag = false;
		// TransactionDefinition def = new DefaultTransactionDefinition();
		// TransactionStatus status = transactionManager.getTransaction(def);
		try {
			// NamedParameterJdbcTemplate template = new
			// NamedParameterJdbcTemplate(dataSource);
			NamedParameterJdbcTemplate template = new NamedParameterJdbcTemplate(jdbcTemplate.getDataSource());

			String msgUpdateqry = "UPDATE messages SET read_time = CURRENT_TIMESTAMP where message_id = :message_id";

			Issue obj = new Issue();
			obj.setMessage_id(message_id);
			BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(obj);
			int count = template.update(msgUpdateqry, paramSource);
			if (count > 0) {
				flag = true;
			}
			// transactionManager.commit(status);
		} catch (Exception e) {
			// transactionManager.rollback(status);
			throw new Exception(e);
		}
		return flag;
	}
}
