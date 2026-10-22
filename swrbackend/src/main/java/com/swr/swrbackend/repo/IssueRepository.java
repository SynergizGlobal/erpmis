package com.swr.swrbackend.repo;

import java.io.File;
import java.text.SimpleDateFormat;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.Date;
import java.util.List;
import java.util.Objects;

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

import com.swr.swrbackend.DTO.FormHistory;
import com.swr.swrbackend.DTO.Issue;
import com.swr.swrbackend.DTO.Mail;
import com.swr.swrbackend.DTO.Messages;
import com.swr.swrbackend.common.CommonConstants;
import com.swr.swrbackend.common.CommonConstants2;
import com.swr.swrbackend.common.CommonMethods;
import com.swr.swrbackend.common.DateParser;
import com.swr.swrbackend.common.FileUploads;
import com.swr.swrbackend.service.EmailSenderService;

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

	private String formatMultiSelectIds(String input) {
		if (input == null || input.isEmpty())
			return "";

		String cleaned = input.replaceAll("\\s*-.*?(,|$)", "$1") // remove description
				.replaceAll(",+$", ""); // remove trailing commas

		return "'" + cleaned.replace(",", "','") + "'";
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
					+ "LEFT OUTER JOIN department d ON c.department_fk  = d.department "
					+ "left join \"user\" u on c.hod_user_id_fk = u.user_id "
					+ "where contract_id_fk is not null and contract_id_fk <> '' ";
			int arrSize = 0;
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

				String formatted = formatMultiSelectIds(obj.getCategory_fk());
				qry += " and category_fk IN (" + formatted + ")";
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStatus_fk())) {
				// qry = qry + " and status_fk = ?";
				// arrSize++;

				String formatted = formatMultiSelectIds(obj.getStatus_fk());
				qry += " and status_fk IN (" + formatted + ")";
			}

			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_fk())) {
				// qry = qry + " and c.department_fk = ?";
				// arrSize++;

				String formatted = formatMultiSelectIds(obj.getDepartment_fk());
				qry += " and c.department_fk IN (" + formatted + ")";
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getHod())) {
				// qry = qry + " and u.designation = ?";
				// arrSize++;

				String formatted = formatMultiSelectIds(obj.getHod());
				qry += " and u.designation IN (" + formatted + ")";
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

			Object[] pValues = new Object[arrSize];

			int i = 0;
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				pValues[i++] = obj.getProject_id_fk();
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
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				qry = qry + " and project_id_fk = ?";
				arrSize++;
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {
				// qry = qry + " and contract_id_fk = ?";
				// arrSize++;

				String formatted = formatMultiSelectIds(obj.getContract_id_fk());
				qry = qry + " and contract_id_fk IN (" + formatted + ")";

			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getCategory_fk())) {
				// qry = qry + " and category_fk = ?";
				// arrSize++;

				String formatted = formatMultiSelectIds(obj.getCategory_fk());
				qry += " and category_fk IN (" + formatted + ")";

			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStatus_fk())) {
				// qry = qry + " and status_fk = ?";
				// arrSize++;

				String formatted = formatMultiSelectIds(obj.getStatus_fk());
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

				String formatted = formatMultiSelectIds(obj.getHod());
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

			Object[] pValues = new Object[arrSize];

			int i = 0;
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				pValues[i++] = obj.getProject_id_fk();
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
					+ "LEFT OUTER JOIN department d ON c.department_fk  = d.department "
					+ "left join \"user\" u on c.hod_user_id_fk = u.user_id "
					+ " where category_fk is not null and category_fk <> '' ";

			int arrSize = 0;
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				qry = qry + " and project_id_fk = ?";
				arrSize++;
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {
				// qry = qry + " and contract_id_fk = ?";
				// arrSize++;

				String formatted = formatMultiSelectIds(obj.getContract_id_fk());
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

				String formatted = formatMultiSelectIds(obj.getStatus_fk());
				qry += " and status_fk IN (" + formatted + ")";

			}

			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_fk())) {
				// qry = qry + " and c.contract_department = ?";
				// arrSize++;

				String formatted = formatMultiSelectIds(obj.getDepartment_fk());
				qry += " and c.contract_department IN (" + formatted + ")";
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getHod())) {
				// qry = qry + " and u.user_id = ?";
				// arrSize++;

				String formatted = formatMultiSelectIds(obj.getHod());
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

			Object[] pValues = new Object[arrSize];

			int i = 0;
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				pValues[i++] = obj.getProject_id_fk();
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
					+ "LEFT OUTER JOIN department d ON c.department_fk  = d.department "
					+ "left join \"user\" u on i.responsible_person = u.designation "
					+ "where responsible_person is not null and responsible_person <> '' ";

			int arrSize = 0;
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				qry = qry + " and project_id_fk = ?";
				arrSize++;
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {
				// qry = qry + " and contract_id_fk = ?";
				// arrSize++;

				String formatted = formatMultiSelectIds(obj.getContract_id_fk());
				qry = qry + " and contract_id_fk IN (" + formatted + ")";

			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getCategory_fk())) {
				// qry = qry + " and category_fk = ?";
				// arrSize++;

				String formatted = formatMultiSelectIds(obj.getCategory_fk());
				qry += " and category_fk IN (" + formatted + ")";

			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStatus_fk())) {
				// qry = qry + " and status_fk = ?";
				// arrSize++;

				String formatted = formatMultiSelectIds(obj.getStatus_fk());
				qry += " and status_fk IN (" + formatted + ")";

			}

			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_fk())) {
				// qry = qry + " and c.department_fk = ?";
				// arrSize++;

				String formatted = formatMultiSelectIds(obj.getDepartment_fk());
				qry += " and c.department_fk IN (" + formatted + ")";
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getResponsible_person())) {
				// qry = qry + " and responsible_person = ?";
				// arrSize++;

				String formatted = formatMultiSelectIds(obj.getResponsible_person());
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

			Object[] pValues = new Object[arrSize];

			int i = 0;
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				pValues[i++] = obj.getProject_id_fk();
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
					+ "LEFT OUTER JOIN department d ON c.department_fk  = d.department "
					+ "left join \"user\" u on c.hod_user_id_fk = u.user_id "
					+ "where status_fk is not null and status_fk <> '' ";

			int arrSize = 0;
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				qry = qry + " and project_id_fk = ?";
				arrSize++;
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {
				// qry = qry + " and contract_id_fk = ?";
				// arrSize++;

				String formatted = formatMultiSelectIds(obj.getContract_id_fk());
				qry = qry + " and contract_id_fk IN (" + formatted + ")";
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getCategory_fk())) {
				// qry = qry + " and category_fk = ?";
				// arrSize++;

				String formatted = formatMultiSelectIds(obj.getCategory_fk());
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

				String formatted = formatMultiSelectIds(obj.getDepartment_fk());
				qry += " and c.contract_department IN (" + formatted + ")";
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getHod())) {
				// qry = qry + " and u.user_id = ?";
				// arrSize++;

				String formatted = formatMultiSelectIds(obj.getHod());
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

			Object[] pValues = new Object[arrSize];

			int i = 0;
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				pValues[i++] = obj.getProject_id_fk();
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
					+ "LEFT OUTER JOIN department d ON c.department_fk  = d.department "
					+ "left join \"user\" u on c.hod_user_id_fk = u.user_id "
					+ "where hod_user_id_fk is not null and hod_user_id_fk <> '' ";

			int arrSize = 0;
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				qry = qry + " and project_id_fk = ?";
				arrSize++;
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {
				// qry = qry + " and contract_id_fk = ?";
				// arrSize++;

				String formatted = formatMultiSelectIds(obj.getContract_id_fk());
				qry = qry + " and contract_id_fk IN (" + formatted + ")";

			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getCategory_fk())) {
				// qry = qry + " and category_fk = ?";
				// arrSize++;

				String formatted = formatMultiSelectIds(obj.getCategory_fk());
				qry += " and category_fk IN (" + formatted + ")";

			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStatus_fk())) {
				// qry = qry + " and status_fk = ?";
				// arrSize++;

				String formatted = formatMultiSelectIds(obj.getStatus_fk());
				qry += " and status_fk IN (" + formatted + ")";

			}

			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_fk())) {
				// qry = qry + " and c.department_fk = ?";
				// arrSize++;

				String formatted = formatMultiSelectIds(obj.getDepartment_fk());
				qry += " and c.department_fk IN (" + formatted + ")";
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

			Object[] pValues = new Object[arrSize];

			int i = 0;
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				pValues[i++] = obj.getProject_id_fk();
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
					+ "LEFT JOIN department d ON c.department_fk = d.department "
					+ "LEFT JOIN railway r ON i.zonal_railway_fk = r.railway_id " + "WHERE issue_id IS NOT NULL";
			int arrSize = 0;
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				qry = qry + " and project_id_fk = ?";
				arrSize++;
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {
				// qry = qry + " and contract_id_fk = ?";
				// arrSize++;

				String formatted = formatMultiSelectIds(obj.getContract_id_fk());
				qry = qry + " and contract_id_fk IN (" + formatted + ")";
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getHod())) {
				// qry = qry + " and u.user_id = ?";
				// arrSize++;

				String formatted = formatMultiSelectIds(obj.getHod());
				qry += " and u.user_id IN (" + formatted + ")";
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getCategory_fk())) {
				// qry = qry + " and category_fk = ?";
				// arrSize++;

				String formatted = formatMultiSelectIds(obj.getCategory_fk());
				qry += " and category_fk IN (" + formatted + ")";
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStatus_fk())) {
				// qry = qry + " and status_fk = ?";
				// arrSize++;

				String formatted = formatMultiSelectIds(obj.getStatus_fk());
				qry += " and status_fk IN (" + formatted + ")";
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_fk())) {
				// qry = qry + " and c.contract_department = ?";
				// arrSize++;

				String formatted = formatMultiSelectIds(obj.getDepartment_fk());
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
						+ "or location in(select fob_id_fk from fob_contract_responsible_people where responsible_people_id_fk = ?))";
				arrSize++;
				arrSize++;
				arrSize++;
				arrSize++;
				arrSize++;
				arrSize++;
				arrSize++;
			}

			Object[] pValues = new Object[arrSize];

			int i = 0;
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				pValues[i++] = obj.getProject_id_fk();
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
			String qry = "select status from issue_status";
			objsList = jdbcTemplate.query(qry, new BeanPropertyRowMapper<Issue>(Issue.class));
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
			String qry = "select short_description,issues_related_to from issue_category_title ";
			int arraSize = 0;
			if (!StringUtils.isEmpty(obj.getCategory_fk())) {
				qry = qry + "where issue_category_fk = ? ";
				arraSize++;
			}
			qry = qry + "group by short_description,issues_related_to order by short_description ";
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

	/** Structures for a contract, optionally narrowed to one structure type. Returns id + name (names repeat). */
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
			if (!StringUtils.isEmpty(obj.getStructure_type())) {
				qry = qry + "and s.structure_type_fk = ? ";
				pValues.add(obj.getStructure_type());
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
	 * Replaces the issue's selected structures/components (issue_structure /
	 * issue_component) with what the form sent in structure_ids_json /
	 * components_json. A component is kept only if its structure is among the
	 * selected structures.
	 */
	private void saveIssueStructures(Issue obj, NamedParameterJdbcTemplate template) throws Exception {
		com.fasterxml.jackson.databind.ObjectMapper mapper = new com.fasterxml.jackson.databind.ObjectMapper();
		String[] ids = StringUtils.isEmpty(obj.getStructure_ids_json()) ? new String[0]
				: mapper.readValue(obj.getStructure_ids_json(), String[].class);
		List<Integer> structureIds = toStructureIds(ids);

		List<java.util.Map<String, String>> components = StringUtils.isEmpty(obj.getComponents_json())
				? List.of()
				: mapper.readValue(obj.getComponents_json(),
						new com.fasterxml.jackson.core.type.TypeReference<List<java.util.Map<String, String>>>() {
						});

		MapSqlParameterSource issueParam = new MapSqlParameterSource("issue_id", Integer.parseInt(obj.getIssue_id()));
		template.update("DELETE FROM issue_component WHERE issue_id_fk = :issue_id", issueParam);
		template.update("DELETE FROM issue_structure WHERE issue_id_fk = :issue_id", issueParam);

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
					            structure_type,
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
					NULLIF(TRIM(:structure_type), ''),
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

				MultipartFile multipartFile = obj.getIssueFiles()[i];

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

			if (!StringUtils.isEmpty(obj.getCorrective_measure())) {
				if (!obj.getCorrective_measure().equals(obj.getComment())
						&& StringUtils.isEmpty(obj.getExisting_status_fk())) {
					obj.setComment(obj.getCorrective_measure());
				}
			}
			if (!StringUtils.isEmpty(obj.getRemarks_new())
					&& "Escalated".equalsIgnoreCase(obj.getExisting_status_fk())) {
				obj.setComment(obj.getRemarks_new());
			}
			if (!StringUtils.isEmpty(obj.getEscalated_to())) {
				obj.setAssigned_person_user_id_fk(obj.getEscalated_to());
			} else if (!StringUtils.isEmpty(obj.getResponsible_person())) {
				obj.setAssigned_person_user_id_fk(obj.getResponsible_person());
			} else {
				obj.setAssigned_person_user_id_fk(obj.getDy_hod_user_id_fk());
			}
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
			String qry = "INSERT INTO issue_history(issue_id_fk,issue_status_fk,assigned_person_user_id_fk,comment,created_by,created_date) "
					+ "VALUES "
					+ "(:issue_id::INTEGER,:status_fk,:assigned_person_user_id_fk,:comment,:created_by_user_id_fk,CURRENT_TIMESTAMP)";
			BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(obj);
			int count = template.update(qry, paramSource);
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
			String qry = "select comment,created_by,created_date,u.user_name from issue_history i left join \"user\" u on u.user_id=i.created_by where 0=0  ";
			int arraSize = 0;
			if (!StringUtils.isEmpty(obj.getIssue_id())) {
				qry = qry + "and issue_id_fk = ? ";
				arraSize++;
			}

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
					    i.structure_type,
					    i.impacted_chainage_from,
					    i.impacted_chainage_to
					FROM issue i
					LEFT JOIN "user" u2 ON i.responsible_person = u2.user_id
					LEFT JOIN "user" u3 ON i.escalated_to = u3.user_id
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

				// ================= Selected Structures / Components =================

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

				if (!StringUtils.isEmpty(obj.getUser_id())) {

					if (obj.getUser_id().equals(iObj.getResponsible_person())
							|| obj.getUser_id().equals(iObj.getEscalated_to())
							|| obj.getUser_id().equals(iObj.getHod_user_id_fk())
							|| obj.getUser_id().equals(iObj.getDy_hod_user_id_fk())
							|| CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {

						iObj.setReadonlyForm(false);

					} else {
						iObj.setReadonlyForm(true);
					}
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
					    structure_type = NULLIF(TRIM(:structure_type), ''),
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

				String placeholders = "";
				String issue_file_ids = "";
				for (int i = 0; i < arraySize; i++) {
					if (!StringUtils.isEmpty(obj.getIssue_file_ids()) && obj.getIssue_file_ids().length > 0
							&& !StringUtils.isEmpty(obj.getIssue_file_ids()[i])) {
						placeholders = placeholders + "?,";
						issue_file_ids = issue_file_ids + obj.getIssue_file_ids()[i] + ",";
					}
				}

				if (!StringUtils.isEmpty(placeholders)) {
					placeholders = org.apache.commons.lang3.StringUtils.chop(placeholders);
					issue_file_ids = org.apache.commons.lang3.StringUtils.chop(issue_file_ids);

					String deleteFilesQry = "DELETE FROM issue_files WHERE id NOT IN (" + issue_file_ids
							+ ") AND issue_id_fk = :issue_id::INTEGER";
					Issue fileObj = new Issue();
					fileObj.setIssue_id(obj.getIssue_id());
					paramSource = new BeanPropertySqlParameterSource(fileObj);
					template.update(deleteFilesQry, paramSource);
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
					if (((!StringUtils.isEmpty(obj.getDescription()))
							&& !obj.getDescription().equals(issue.getDescription()))
							|| ((!StringUtils.isEmpty(obj.getPriority_fk())
									&& !obj.getPriority_fk().equals(issue.getPriority_fk())))
							|| ((!StringUtils.isEmpty(obj.getCorrective_measure())
									&& !obj.getCorrective_measure().equals(issue.getCorrective_measure())))
							|| ((!StringUtils.isEmpty(obj.getZonal_railway_fk())
									&& !obj.getZonal_railway_fk().equals(issue.getZonal_railway_fk())))
							|| ((!StringUtils.isEmpty(obj.getOther_organization())
									&& !obj.getOther_organization().equals(issue.getOther_organization())))
							|| ((!StringUtils.isEmpty(obj.getOther_org_resposible_person_name())
									&& !obj.getOther_org_resposible_person_name()
											.equals(issue.getOther_org_resposible_person_name())))
							|| ((!StringUtils.isEmpty(obj.getOther_org_resposible_person_designation())
									&& !obj.getOther_org_resposible_person_designation()
											.equals(issue.getOther_org_resposible_person_designation())))
							|| ((!StringUtils.isEmpty(obj.getStatus_fk())
									&& !obj.getStatus_fk().equals(issue.getStatus_fk())))
							|| ((!StringUtils.isEmpty(obj.getDate()) && !obj.getDate().equals(issue.getDate())))
							|| ((!StringUtils.isEmpty(obj.getAssigned_date())
									&& !obj.getAssigned_date().equals(issue.getAssigned_date())))
							|| ((!StringUtils.isEmpty(obj.getEscalation_date())
									&& !obj.getEscalation_date().equals(issue.getEscalation_date())))
							|| ((!StringUtils.isEmpty(obj.getEscalated_to())
									&& !obj.getEscalated_to().equals(issue.getEscalated_to())))
							|| ((!StringUtils.isEmpty(obj.getResponsible_person())
									&& !obj.getResponsible_person().equals(issue.getResponsible_person())))
							|| newFileAdded == true) {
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
