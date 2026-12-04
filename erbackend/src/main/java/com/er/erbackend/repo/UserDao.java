package com.er.erbackend.repo;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.BeanPropertyRowMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.namedparam.BeanPropertySqlParameterSource;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import com.er.erbackend.DTO.Contract;
import com.er.erbackend.DTO.LandAcquisition;
import com.er.erbackend.DTO.OrganizationDTO;
import com.er.erbackend.DTO.RandRMain;
import com.er.erbackend.DTO.RfiPermissionDTO;
//import com.er.erbackend.DTO.RfiPermissionDTO;
import com.er.erbackend.DTO.Risk;
import com.er.erbackend.DTO.Structure;
import com.er.erbackend.DTO.StructureContractsDTO;
import com.er.erbackend.DTO.StructureFilterDTO;
import com.er.erbackend.DTO.StructureTypesDTO;
import com.er.erbackend.DTO.StructuresDTO;
import com.er.erbackend.DTO.User;
//import com.er.erbackend.entity.User;
import com.er.erbackend.DTO.UtilityShifting;
import com.er.erbackend.common.CommonConstants;
import com.er.erbackend.common.CommonMethods;
import com.er.erbackend.common.DBConnectionHandler;
import com.er.erbackend.config.EncryptDecrypt;
import com.er.erbackend.reference.model.TrainingType;

@Repository
public class UserDao implements IUserDao {

	@Autowired
	private JdbcTemplate jdbcTemplate;

	private final RowMapper<User> rowMapper = new BeanPropertyRowMapper<>(User.class);

	private com.er.erbackend.entity.User toEntity(User dto) {
		com.er.erbackend.entity.User e = new com.er.erbackend.entity.User();

		e.setUserId(dto.getUser_id());
		e.setUserName(dto.getUser_name());
		e.setEmailId(dto.getEmail_id());
		e.setPassword(dto.getPassword());
		e.setDepartmentFk(dto.getDepartment_fk());
		e.setReportingToIdSrfk(dto.getReporting_to_id_srfk());
		e.setUserRoleNameFk(dto.getUser_role_name_fk());

		return e;
	}

	public Optional<com.er.erbackend.entity.User> findById(String userId) {
		String sql = """
				SELECT *
				FROM \"user\"
				WHERE user_id = ?
				""";

		List<User> dtoList = jdbcTemplate.query(sql, rowMapper, userId);

		return dtoList.stream().findFirst().map(this::toEntity);
	}

	public List<com.er.erbackend.entity.User> findByUserNameContainingIgnoreCase(String userName) {
		String sql = """
				SELECT *
				FROM \"user\"
				WHERE LOWER(user_name) LIKE LOWER(?)
				""";

		return jdbcTemplate.query(sql, rowMapper, "%" + userName + "%").stream().map(this::toEntity).toList();
	}

	public Optional<com.er.erbackend.entity.User> findByEmailId(String emailId) {
		String sql = """
				SELECT *
				FROM \"user\"
				WHERE email_id = ?
				""";

		return jdbcTemplate.query(sql, rowMapper, emailId).stream().findFirst().map(this::toEntity);
	}

	public Optional<com.er.erbackend.entity.User> findByUserName(String userName) {
		String sql = """
				SELECT *
				FROM \"user\"
				WHERE user_name = ?
				""";

		return jdbcTemplate.query(sql, rowMapper, userName).stream().findFirst().map(this::toEntity);
	}

	@Override
	public String getRoleCode(String userRoleNameFk) {
		String sql = "SELECT user_role_code FROM user_role WHERE user_role_name = ?";
		return jdbcTemplate.queryForObject(sql, new Object[] { userRoleNameFk }, String.class);
	}

	@Override
	public List<User> getUserTypesFilter(User obj) throws Exception {
		List<User> objsList = null;
		try {
			String qry = "select u.user_type_fk FROM \"user\" u "
					+ "left outer join \"user\" usr ON u.reporting_to_id_srfk = usr.user_id "
					+ "where u.user_type_fk is not null and u.user_type_fk <> '' ";
			int arrSize = 0;
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getUser_role_name_fk())) {
				qry = qry + " and u.user_role_name_fk = ? ";
				arrSize++;
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_fk())) {
				qry = qry + " and u.department_fk = ? ";
				arrSize++;
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getReporting_to_id_srfk())) {
				qry = qry + " and u.reporting_to_id_srfk = ? ";
				arrSize++;
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getUser_type_fk())) {
				qry = qry + " and u.user_type_fk = ?";
				arrSize++;
			}
			qry = qry + " GROUP BY u.user_type_fk ORDER BY  "
					+ "					case when u.user_type_fk='HOD' then 1 "
					+ "					when u.user_type_fk='DYHOD' then 2 "
					+ "					when u.user_type_fk='Officers ( Jr./Sr. Scale )' then 3 "
					+ "					when u.user_type_fk='Others' then 4 when u.user_type_fk='Training' then 5  "
					+ "					end asc";
			Object[] pValues = new Object[arrSize];

			int i = 0;
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getUser_role_name_fk())) {
				pValues[i++] = obj.getUser_role_name_fk();
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_fk())) {
				pValues[i++] = obj.getDepartment_fk();
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getReporting_to_id_srfk())) {
				pValues[i++] = obj.getReporting_to_id_srfk();
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getUser_type_fk())) {
				pValues[i++] = obj.getUser_type_fk();
			}

			objsList = jdbcTemplate.query(qry, pValues, new BeanPropertyRowMapper<User>(User.class));
		} catch (Exception e) {
			throw new Exception(e);
		}
		return objsList;
	}

	@Override
	public List<User> getUserRolesFilter(User obj) throws Exception {
		List<User> objsList = null;
		try {
			String qry = "select user_role_name_fk FROM \"user\" u "
					+ "where user_role_name_fk is not null and user_role_name_fk <> '' ";
			int arrSize = 0;
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getUser_role_name_fk())) {
				qry = qry + " and user_role_name_fk = ? ";
				arrSize++;
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_fk())) {
				qry = qry + " and department_fk = ? ";
				arrSize++;
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getReporting_to_id_srfk())) {
				qry = qry + " and reporting_to_id_srfk = ? ";
				arrSize++;
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getUser_type_fk())) {
				qry = qry + " and u.user_type_fk = ? ";
				arrSize++;
			}
			qry = qry + " GROUP BY user_role_name_fk ";
			Object[] pValues = new Object[arrSize];

			int i = 0;
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getUser_role_name_fk())) {
				pValues[i++] = obj.getUser_role_name_fk();
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_fk())) {
				pValues[i++] = obj.getDepartment_fk();
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getReporting_to_id_srfk())) {
				pValues[i++] = obj.getReporting_to_id_srfk();
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getUser_type_fk())) {
				pValues[i++] = obj.getUser_type_fk();
			}
			objsList = jdbcTemplate.query(qry, pValues, new BeanPropertyRowMapper<User>(User.class));
		} catch (Exception e) {
			throw new Exception(e);
		}
		return objsList;
	}

	@Override
	public List<User> getUserDepartmentsFilter(User obj) throws Exception {
		List<User> objsList = null;
		try {
			String qry = "select u.department_fk,department_name " + "FROM \"user\" u "
					+ "LEFT OUTER JOIN department d ON u.department_fk = d.department "
					+ "where u.department_fk is not null and u.department_fk <> '' ";
			int arrSize = 0;
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getUser_role_name_fk())) {
				qry = qry + " and u.user_role_name_fk = ? ";
				arrSize++;
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_fk())) {
				qry = qry + " and u.department_fk = ? ";
				arrSize++;
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getReporting_to_id_srfk())) {
				qry = qry + " and u.reporting_to_id_srfk = ? ";
				arrSize++;
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getUser_type_fk())) {
				qry = qry + " and u.user_type_fk = ? ";
				arrSize++;
			}
			qry = qry + " GROUP BY u.department_fk,department_name";
			Object[] pValues = new Object[arrSize];

			int i = 0;
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getUser_role_name_fk())) {
				pValues[i++] = obj.getUser_role_name_fk();
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_fk())) {
				pValues[i++] = obj.getDepartment_fk();
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getReporting_to_id_srfk())) {
				pValues[i++] = obj.getReporting_to_id_srfk();
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getUser_type_fk())) {
				pValues[i++] = obj.getUser_type_fk();
			}
			objsList = jdbcTemplate.query(qry, pValues, new BeanPropertyRowMapper<User>(User.class));
		} catch (Exception e) {
			throw new Exception(e);
		}
		return objsList;
	}

	@Override
	public List<User> getUserReportingToListFilter(User obj) throws Exception {
		List<User> objsList = null;
		try {
			String qry = "select usr.designation,u.reporting_to_id_srfk AS user_id,usr.user_name as reporting_to_name "
					+ "FROM \"user\" u " + "left outer join \"user\" usr ON u.reporting_to_id_srfk = usr.user_id "
					+ "where u.reporting_to_id_srfk is not null and u.reporting_to_id_srfk <> '' and usr.user_name<> '' ";
			int arrSize = 0;
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getUser_role_name_fk())) {
				qry = qry + " and u.user_role_name_fk = ? ";
				arrSize++;
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_fk())) {
				qry = qry + " and u.department_fk = ? ";
				arrSize++;
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getReporting_to_id_srfk())) {
				qry = qry + " and u.reporting_to_id_srfk = ? ";
				arrSize++;
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getUser_type_fk())) {
				qry = qry + " and u.user_type_fk = ? ";
				arrSize++;
			}
			qry = qry + " GROUP BY usr.designation,u.reporting_to_id_srfk,usr.user_name  ";

			Object[] pValues = new Object[arrSize];

			int i = 0;
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getUser_role_name_fk())) {
				pValues[i++] = obj.getUser_role_name_fk();
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_fk())) {
				pValues[i++] = obj.getDepartment_fk();
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getReporting_to_id_srfk())) {
				pValues[i++] = obj.getReporting_to_id_srfk();
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getUser_type_fk())) {
				pValues[i++] = obj.getUser_type_fk();
			}
			objsList = jdbcTemplate.query(qry, pValues, new BeanPropertyRowMapper<User>(User.class));
		} catch (Exception e) {
			throw new Exception(e);
		}
		return objsList;
	}

	@Override
	public List<User> getStructuresByContractId(User obj) throws Exception {
		List<User> objsList = null;
		try {
			String qry = "select DISTINCT Structure,structure_id as structure_id_fk from p6_activities p "
					+ "left join structure s on s.structure_id=p.structure_id_fk " + "where p.contract_id_fk=?";

			int arrSize = 1;
			Object[] pValues = new Object[arrSize];
			int i = 0;
			pValues[i++] = obj.getContract_id_fk();
			objsList = jdbcTemplate.query(qry, pValues, new BeanPropertyRowMapper<User>(User.class));
		} catch (Exception e) {
			throw new Exception(e);
		}
		return objsList;
	}

	@Override
	public List<User> getUsersList(User obj) throws Exception {
		List<User> objsList = new ArrayList<User>();
		try {
			String qry = """
					SELECT
					    u.user_id,
					    u.user_name,
					    u.password,
					    u.designation,
					    u.email_id,
					    u.organization,
					    u.mobile_number,
					    u.personal_contact_number,
					    u.landline,
					    u.extension,
					    u.department_fk,
					    u.reporting_to_id_srfk,
					    u.pmis_key_fk,
					    u.user_role_name_fk,
					    u.remarks,
					    u.user_type_fk,
					    u.user_image,
					    d.department_name,
					    usr.designation AS reporting_to_name,

					    (
					        SELECT TO_CHAR(MAX(login_date_time),
					               'DD-MM-YYYY HH12:MI:SS AM')
					        FROM user_login_details
					        WHERE user_id_fk = u.user_id
					    ) AS last_login,

					    (
					        SELECT COUNT(*)
					        FROM user_login_details
					        WHERE user_id_fk = u.user_id
					        AND login_date_time >= CURRENT_TIMESTAMP - INTERVAL '7 days'
					    ) AS last7DaysLogins,

					    (
					        SELECT COUNT(*)
					        FROM user_login_details
					        WHERE user_id_fk = u.user_id
					        AND login_date_time >= CURRENT_TIMESTAMP - INTERVAL '30 days'
					    ) AS last30DaysLogins

					FROM "user" u
					LEFT JOIN department d
					       ON u.department_fk = d.department
					LEFT JOIN "user" usr
					       ON u.reporting_to_id_srfk = usr.user_id
					WHERE u.user_id IS NOT NULL
					""";

			int arrSize = 0;
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getUser_role_name_fk())) {
				qry = qry + " and u.user_role_name_fk = ? ";
				arrSize++;
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_fk())) {
				qry = qry + " and u.department_fk = ? ";
				arrSize++;
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getReporting_to_id_srfk())) {
				qry = qry + " and u.reporting_to_id_srfk = ? ";
				arrSize++;
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getUser_type_fk())) {
				qry = qry + " and u.user_type_fk = ? ";
				arrSize++;
			}
			Object[] pValues = new Object[arrSize];

			int i = 0;
			/*
			 * pValues[i++] = CommonConstants2.LOGIN_EVENT_TYPE_LOGIN; pValues[i++] =
			 * CommonConstants2.LOGIN_EVENT_TYPE_LOGIN; pValues[i++] =
			 * CommonConstants2.LOGIN_EVENT_TYPE_LOGIN;
			 */
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getUser_role_name_fk())) {
				pValues[i++] = obj.getUser_role_name_fk();
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_fk())) {
				pValues[i++] = obj.getDepartment_fk();
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getReporting_to_id_srfk())) {
				pValues[i++] = obj.getReporting_to_id_srfk();
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getUser_type_fk())) {
				pValues[i++] = obj.getUser_type_fk();
			}

			// qry = qry + " order by case when (u.user_id like '%Dummy%') then 0 else 1 end
			// desc,case when (u.user_name like '%user%') then 0 else 1 end desc, " +
			// "case when(u.pmis_key_fk like '%SGS%') then 0 else 1 end desc";

			objsList = jdbcTemplate.query(qry, pValues, new BeanPropertyRowMapper<User>(User.class));

		} catch (Exception e) {
			throw new Exception(e);
		}
		return objsList;
	}

	@Override
	public String checkPMISKeyAvailability(User obj) throws Exception {
		String pmis_key = "Available"; // CHANGED: Default to "Available" instead of "NoKey"

		try {

			String qry = "SELECT COUNT(*) FROM \"user\" WHERE pmis_key_fk = ?";
			int count = jdbcTemplate.queryForObject(qry, new Object[] { obj.getPmis_key_fk() }, Integer.class);

			if (count > 0) {
				pmis_key = "Taken"; // Key is already assigned to a user
			}
			// If count == 0, pmis_key remains "Available"

		} catch (Exception e) {
			// Optional: Log the error but don't necessarily throw
			// logger.error("Error checking PMIS key: " + e.getMessage());
			throw new Exception(e);
		}

		return pmis_key;
	}

	@Override
	public List<User> getUserReportingToList(User obj) throws Exception {
		List<User> objsList = null;
		try {
			String qry = "select user_id,designation,user_name FROM \"user\" u where 1=1 ";
			int arrSize = 0;
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_fk())
					&& CommonConstants.USER_TYPE_HOD.equals(obj.getUser_type_fk())) {
				qry = qry + " and (department_fk = ? or department_fk = ?) ";
				arrSize++;
				arrSize++;
			} else if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_fk())) {
				qry = qry + " and department_fk = ? ";
				arrSize++;
			}

			Object[] pValues = new Object[arrSize];
			int i = 0;
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_fk())
					&& CommonConstants.USER_TYPE_HOD.equals(obj.getUser_type_fk())) {
				pValues[i++] = obj.getDepartment_fk();
				pValues[i++] = CommonConstants.DEPARTMENT_ID_MANAGEMENT;
			} else if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_fk())) {
				pValues[i++] = obj.getDepartment_fk();
			}
			objsList = jdbcTemplate.query(qry, pValues, new BeanPropertyRowMapper<User>(User.class));
		} catch (Exception e) {
			throw new Exception(e);
		}
		return objsList;
	}

	@Override
	public List<User> getUserRoles() throws Exception {
		List<User> objsList = null;
		try {
			String qry = "select user_role_name,user_role_code from user_role";

			objsList = jdbcTemplate.query(qry, new BeanPropertyRowMapper<User>(User.class));
		} catch (Exception e) {
			throw new Exception(e);
		}
		return objsList;
	}

	@Override
	public List<User> getUserTypes() throws Exception {
		List<User> objsList = null;
		try {
			String qry = "select user_type as user_type_fk from user_type";

			objsList = jdbcTemplate.query(qry, new BeanPropertyRowMapper<User>(User.class));
		} catch (Exception e) {
			throw new Exception(e);
		}
		return objsList;
	}

	@Override
	public List<User> getUserDepartments() throws Exception {
		List<User> objsList = null;
		try {
			String qry = "select department,department_name from department";

			objsList = jdbcTemplate.query(qry, new BeanPropertyRowMapper<User>(User.class));
		} catch (Exception e) {
			throw new Exception(e);
		}
		return objsList;
	}

	@Override
	public List<User> getPmisKeys() throws Exception {
		List<User> objsList = null;
		try {
			String qry = "select pmis_key as pmis_key_fk from pmis_key";

			objsList = jdbcTemplate.query(qry, new BeanPropertyRowMapper<User>(User.class));
		} catch (Exception e) {
			throw new Exception(e);
		}
		return objsList;
	}

	@Override
	public List<User> getModuleSList(User obj) throws Exception {
		List<User> objsList = null;
		try {
			String qry = "select distinct module_name" + " from module" + " where soft_delete_status_fk = 'Active'";
			objsList = jdbcTemplate.query(qry, new BeanPropertyRowMapper<User>(User.class));
		} catch (Exception e) {
			throw new Exception(e);
		}
		return objsList;
	}

	@Override
	public List<Contract> getContractsList(User obj) throws Exception {
		List<Contract> objsList = new ArrayList<Contract>();
		try {
			String qry = "select contract_id,contract_short_name from contract ";
			objsList = jdbcTemplate.query(qry, new BeanPropertyRowMapper<Contract>(Contract.class));
		} catch (Exception e) {
			throw new Exception(e);
		}
		return objsList;
	}
	
	@Override
	public List<TrainingType> getApprovalAuthorityList() throws Exception {
	    List<TrainingType> objsList = new ArrayList<TrainingType>();
	    try {
	        String qry = "select approval_authority from approval_authority";
	        objsList = jdbcTemplate.query(qry, new BeanPropertyRowMapper<TrainingType>(TrainingType.class));
	    } catch (Exception e) {
	        throw new Exception(e);
	    }
	    return objsList;
	}
	
	
	@Override
	public List<OrganizationDTO> getOrganizationListUserForm() throws Exception {

	    String qry = """
	        SELECT DISTINCT
	            contractor_id AS id,
	            contractor_name AS name
	        FROM contractor
	        ORDER BY contractor_name
	        """;

	    try {
	        return jdbcTemplate.query(
	            qry,
	            new BeanPropertyRowMapper<>(OrganizationDTO.class)
	        );
	    } catch (Exception e) {
	        throw new Exception("Error fetching contractor list", e);
	    }
	}

	@Override
	public List<Structure> getStructuresList(User obj) throws Exception {
		List<Structure> objsList = new ArrayList<Structure>();
		try {
			String qry = "select DISTINCT structure,structure_id,p.contract_id_fk from p6_activities p "
					+ "left join structure s on s.structure_id=p.structure_id_fk ";
			objsList = jdbcTemplate.query(qry, new BeanPropertyRowMapper<Structure>(Structure.class));
		} catch (Exception e) {
			throw new Exception(e);
		}
		return objsList;
	}

	@Override
	public List<Risk> getRiskList(User obj) throws Exception {
		List<Risk> objsList = new ArrayList<Risk>();
		try {
			String qry = "select contract_id,contract_short_name  from contract ";
			objsList = jdbcTemplate.query(qry, new BeanPropertyRowMapper<Risk>(Risk.class));
		} catch (Exception e) {
			throw new Exception(e);
		}
		return objsList;
	}
	
	
	
	@Override
	public List<LandAcquisition> getLandListFromProject(User obj) throws Exception {
		List<LandAcquisition> objsList = new ArrayList<LandAcquisition>();
		try {
			String qry = "SELECT project_id AS project_id_fk, project_name FROM project";
			objsList = jdbcTemplate.query(qry, new BeanPropertyRowMapper<LandAcquisition>(LandAcquisition.class));
		} catch (Exception e) {
			throw new Exception(e);
		}
		return objsList;
	}

	@Override
	public List<UtilityShifting> getUtilityListFromProject(User obj) throws Exception {
		List<UtilityShifting> objsList = new ArrayList<UtilityShifting>();
		try {
			String qry = "SELECT project_id AS project_id_fk, project_name FROM project";
			objsList = jdbcTemplate.query(qry, new BeanPropertyRowMapper<UtilityShifting>(UtilityShifting.class));
		} catch (Exception e) {
			throw new Exception(e);
		}
		return objsList;
	}
	

	
	public List<LandAcquisition> getLandList(User obj) throws Exception {
		List<LandAcquisition> objsList = new ArrayList<LandAcquisition>();
		try {
			String qry = "select project_id_fk,project_name from la_land_identification la left join project w on la.project_id_fk = w.project_id group by project_id_fk,project_name ";
			objsList = jdbcTemplate.query(qry, new BeanPropertyRowMapper<LandAcquisition>(LandAcquisition.class));
		} catch (Exception e) {
			throw new Exception(e);
		}
		return objsList;
	}

	
	public List<UtilityShifting> getUtilityList(User obj) throws Exception {
		List<UtilityShifting> objsList = new ArrayList<UtilityShifting>();
		try {
			String qry = "select project_id_fk,project_name from utility_shifting us left join project w on us.project_id_fk = w.project_id group by project_id_fk,project_name ";
			objsList = jdbcTemplate.query(qry, new BeanPropertyRowMapper<UtilityShifting>(UtilityShifting.class));
		} catch (Exception e) {
			throw new Exception(e);
		}
		return objsList;
	}

	@Override
	public List<RandRMain> getRRList(User obj) throws Exception {
		List<RandRMain> objsList = new ArrayList<RandRMain>();
		try {
			String qry = "select r.project_id as project_id_fk,project_name from rr r left join project w on r.project_id = w.project_id group by r.project_id,project_name ";
			objsList = jdbcTemplate.query(qry, new BeanPropertyRowMapper<RandRMain>(RandRMain.class));
		} catch (Exception e) {
			throw new Exception(e);
		}
		return objsList;
	}

	

	private String getPermissionModuleName(String permission) {
		if (permission == null || permission.trim().isEmpty()) {
			return null;
		}

		String value = permission.trim();
		int separator = value.lastIndexOf('_');

		if (separator <= 0 || separator == value.length() - 1) {
			return null;
		}

		String status = value.substring(separator + 1).trim();
		if (!"Active".equalsIgnoreCase(status) && !"Inactive".equalsIgnoreCase(status)) {
			return null;
		}

		// Preserve the module name exactly (including its internal spaces).
		return value.substring(0, separator);
	}

	private boolean isPermissionActive(String permission) {
		String moduleName = getPermissionModuleName(permission);
		return moduleName != null
				&& "Active".equalsIgnoreCase(permission.trim()
						.substring(permission.trim().lastIndexOf('_') + 1).trim());
	}

	private void insertStructureContractMappings(
			NamedParameterJdbcTemplate namedParamJdbcTemplate,
			User obj,
			String userId) {

		String[] contractIds = obj.getContract_ids();
		String[] structures = obj.getStructures();
		String[] structureTypes = obj.getStructure_types();

		if (contractIds == null || contractIds.length == 0
				|| structures == null || structures.length == 0) {
			return;
		}

		contractIds = CommonMethods.replaceEmptyByNullInSringArray(contractIds);
		structures = CommonMethods.replaceEmptyByNullInSringArray(structures);

		// One contract can be associated with multiple selected structures.
		if (contractIds.length == 1 && structures.length > 1) {
			structures = new String[] { String.join(",", structures) };
		}

		if (structureTypes != null && structureTypes.length > 0) {
			structureTypes = CommonMethods.replaceEmptyByNullInSringArray(structureTypes);
		}

		String insertSql = """
				INSERT INTO structure_contract_responsible_people
				(structure_id_fk, contract_id_fk, structure_type_fk, responsible_people_id_fk)
				VALUES (:structure_id_fk, :contract_id_fk, :structure_type_fk, :responsible_people_id_fk)
				""";

		int size = Math.min(contractIds.length, structures.length);

		for (int i = 0; i < size; i++) {
			String contractId = contractIds[i];
			String structureValue = structures[i];

			if (contractId == null || contractId.isBlank()
					|| structureValue == null || structureValue.isBlank()
					|| "null".equalsIgnoreCase(contractId.trim())
					|| "null".equalsIgnoreCase(structureValue.trim())) {
				continue;
			}

			for (String structureIdValue : structureValue.split(",")) {
				if (structureIdValue == null || structureIdValue.isBlank()
						|| "null".equalsIgnoreCase(structureIdValue.trim())) {
					continue;
				}

				User mapping = new User();
				mapping.setResponsible_people_id_fk(userId);
				mapping.setContract_id_fk(contractId.trim());
				mapping.setStructure_id_fk(Integer.parseInt(structureIdValue.trim()));

				if (structureTypes != null && i < structureTypes.length
						&& structureTypes[i] != null
						&& !structureTypes[i].isBlank()
						&& !"null".equalsIgnoreCase(structureTypes[i].trim())) {
					mapping.setStructure_type_fk(structureTypes[i].trim());
				}

				namedParamJdbcTemplate.update(
						insertSql,
						new BeanPropertySqlParameterSource(mapping));
			}
		}
	}

	@Override
	public String addUser(User obj) throws Exception {
		String userId = null;
		setDefaultEncryptedPassword(obj);
		// TransactionDefinition def = new DefaultTransactionDefinition();
		// TransactionStatus status = transactionManager.getTransaction(def);...
		try {
			String user_id = getMaxUserId(obj.getUser_role_code());
			obj.setUser_id(user_id);
			
			NamedParameterJdbcTemplate namedParamJdbcTemplate = new NamedParameterJdbcTemplate(
					jdbcTemplate.getDataSource());
			String qry = "INSERT INTO \"user\""
					+ "(user_id,user_name,password,designation,email_id,organization,mobile_number,personal_contact_number,landline,extension,department_fk,reporting_to_id_srfk,user_type_fk,pmis_key_fk,user_role_name_fk,remarks,user_image,is_password_encrypted,is_test_env_enabled) "
					+ "VALUES "
					+ "(:user_id,:user_name,:password,:designation,:email_id,:organization,:mobile_number,:personal_contact_number,:landline,:extension,:department_fk,:reporting_to_id_srfk,:user_type_fk,:pmis_key_fk,:user_role_name_fk,:remarks,:user_image,:is_password_encrypted,:is_test_env_enabled)";
			BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(obj);
			int count = namedParamJdbcTemplate.update(qry, paramSource);
			if (count > 0) {
				userId = user_id;
				obj.setUser_id(userId);
				List<User> module = getModuleSList(obj);
				String qryM = "INSERT INTO user_module  (soft_delete_status,executive_id_fk,module_fk  )VALUES (:soft_delete_status, :executive_id_fk ,:module_fk)";
				for (User uObj : module) {
					obj.setModule_fk(uObj.getModule_name());
					obj.setExecutive_id_fk(userId);
					obj.setSoft_delete_status(CommonConstants.INACTIVE);

					paramSource = new BeanPropertySqlParameterSource(obj);
					namedParamJdbcTemplate.update(qryM, paramSource);
				}
				String[] permissions = obj.getPermissions_check();
				if (permissions != null && permissions.length > 0) {
					String updateModuleStatusSql = """
							UPDATE user_module
							SET soft_delete_status = :soft_delete_status
							WHERE executive_id_fk = :executive_id_fk
							  AND module_fk = :module_fk
							""";

					for (int k = 0; k < permissions.length; k++) {
						String permission = permissions[k];
						String moduleName = getPermissionModuleName(permission);

						if (moduleName == null) {
							continue;
						}

						boolean moduleActive = isPermissionActive(permission);

						obj.setModule_fk(moduleName);
						obj.setExecutive_id_fk(userId);
						obj.setSoft_delete_status(
								moduleActive ? CommonConstants.ACTIVE : CommonConstants.INACTIVE);

						paramSource = new BeanPropertySqlParameterSource(obj);
						namedParamJdbcTemplate.update(updateModuleStatusSql, paramSource);

						// Do not create any module-specific assignments for inactive modules.
						if (!moduleActive) {
							continue;
						}

						if (!StringUtils.isEmpty(permissions[k]) && permissions[k].contains("Contracts")) {
							int c = 0;
						
							String contarctIds = obj.getContract_id();
							obj.setDepartment_id_fk(obj.getDepartment_fk());
							String qry1 = "INSERT INTO contract_executive"
									+ "(contract_id_fk,department_id_fk,executive_user_id_fk) VALUES (:contract_id_fk,:department_id_fk,:executive_user_id_fk)";
							obj.setExecutive_user_id_fk(userId);
							if (!StringUtils.isEmpty(contarctIds)) {

								if (contarctIds.contains(",")) {
									String[] values = contarctIds.split(",");
									int arrSz = values.length;
									for (int i = 0; i < arrSz; i++) {
										obj.setContract_id_fk(values[i]);
										paramSource = new BeanPropertySqlParameterSource(obj);
										c = namedParamJdbcTemplate.update(qry1, paramSource);
									}
								} else {
									obj.setContract_id_fk(contarctIds);
									paramSource = new BeanPropertySqlParameterSource(obj);
									c = namedParamJdbcTemplate.update(qry1, paramSource);
								}
							}
						}
						if (!StringUtils.isEmpty(permissions[k]) && permissions[k].contains("Land Acquisition")) {
							int c = 0;
							  
							String workIds = obj.getLand_work();
							String qry1 = "INSERT INTO land_executives"
									+ "(project_id_fk,executive_user_id_fk) VALUES (:project_id_fk,:executive_user_id_fk)";
							obj.setExecutive_user_id_fk(userId);
							if (!StringUtils.isEmpty(workIds)) {

								if (workIds.contains(",")) {
									String[] values = workIds.split(",");
									int arrSz = values.length;
									for (int i = 0; i < arrSz; i++) {
										obj.setProject_id_fk(values[i]);
										paramSource = new BeanPropertySqlParameterSource(obj);
										c = namedParamJdbcTemplate.update(qry1, paramSource);
									}
								} else {
									obj.setProject_id_fk(workIds);
									paramSource = new BeanPropertySqlParameterSource(obj);
									c = namedParamJdbcTemplate.update(qry1, paramSource);
								}
							}
						}
						if (!StringUtils.isEmpty(permissions[k]) && permissions[k].contains("Utility Shifting")) {
							int c = 0;
							String workIds = obj.getUs_work();
							String qry1 = "INSERT INTO utility_shifting_executives"
									+ "(project_id_fk,executive_user_id_fk) VALUES (:project_id_fk,:executive_user_id_fk)";
							obj.setExecutive_user_id_fk(userId);
							if (!StringUtils.isEmpty(workIds)) {

								if (workIds.contains(",")) {
									String[] values = workIds.split(",");
									int arrSz = values.length;
									for (int i = 0; i < arrSz; i++) {
										obj.setProject_id_fk(values[i]);
										paramSource = new BeanPropertySqlParameterSource(obj);
										c = namedParamJdbcTemplate.update(qry1, paramSource);
									}
								} else {
									obj.setProject_id_fk(workIds);
									paramSource = new BeanPropertySqlParameterSource(obj);
									c = namedParamJdbcTemplate.update(qry1, paramSource);
								}
							}

						}
						if (!StringUtils.isEmpty(permissions[k]) && permissions[k].contains("R & R")) {
							int c = 0;
							String workIds = obj.getRr_work();

							String qry1 = "INSERT INTO rr_executives"
									+ "(project_id_fk,executive_user_id_fk) VALUES (:project_id_fk,:executive_user_id_fk)";
							obj.setExecutive_user_id_fk(userId);
							if (!StringUtils.isEmpty(workIds)) {
								if (workIds.contains(",")) {
									String[] values = workIds.split(",");
									int arrSz = values.length;
									for (int i = 0; i < arrSz; i++) {
										obj.setProject_id_fk(values[i]);
										paramSource = new BeanPropertySqlParameterSource(obj);
										c = namedParamJdbcTemplate.update(qry1, paramSource);
									}
								} else {
									obj.setProject_id_fk(workIds);
									paramSource = new BeanPropertySqlParameterSource(obj);
									c = namedParamJdbcTemplate.update(qry1, paramSource);
								}

							}
						}
	
						
						if ("Execution &  Monitoring".equals(moduleName)) {
							obj.setResponsible_people_id_fk(userId);
							insertStructureContractMappings(namedParamJdbcTemplate, obj, userId);
						}
						
					}
				}
			}
			// transactionManager.commit(status);
		} catch (Exception e) {
			// transactionManager.rollback(status);
			throw new Exception(e);
		}
		return userId;
	}

	public String getMaxUserId(String role_code) throws Exception {

		Connection connection = null;
		PreparedStatement stmt = null;
		ResultSet rs = null;
		String user_id = null;

		try {

			connection = jdbcTemplate.getDataSource().getConnection();

			if (getUserCount(role_code) > 0) {

				String maxIdQry = """
						SELECT
						'PMIS_' || ? || '_' ||
						LPAD(
						    (
						        COALESCE(
						            MAX(
						                CAST(
						                    SUBSTRING(user_id FROM '[0-9]+$')
						                    AS INTEGER
						                )
						            ),
						            0
						        ) + 1
						    )::TEXT,
						    3,
						    '0'
						) AS maxId
						FROM "user"
						WHERE user_id LIKE ?
						""";

				stmt = connection.prepareStatement(maxIdQry);

				stmt.setString(1, role_code);
				stmt.setString(2, "PMIS_" + role_code + "_%");

				rs = stmt.executeQuery();

				if (rs.next()) {
					user_id = rs.getString("maxId");
				}

			} else {

				user_id = "PMIS_" + role_code + "_001";
			}

		} catch (Exception e) {
			throw new Exception(e);
		} finally {
			DBConnectionHandler.closeJDBCResoucrs(connection, stmt, rs);
		}

		return user_id;
	}

	private int getUserCount(String role_code) throws Exception {
		int cnt = 0;
		try {
			String qry = "SELECT count(*) FROM \"user\" WHERE user_id LIKE 'PMIS_" + role_code + "_%'";
			cnt = (int) jdbcTemplate.queryForObject(qry, int.class);
		} catch (Exception e) {
			throw new Exception(e);
		}
		return cnt;
	}

	private void setDefaultEncryptedPassword(User user) throws Exception {

		String plainPassword = "1234";
		String encryptedPassword = EncryptDecrypt.encrypt(plainPassword);
		user.setPassword(encryptedPassword);
		user.setIs_password_encrypted("true");
		user.setIs_test_env_enabled("true");
	}

	@Override
	public User getUser(User obj) throws Exception {
		User uobj = null;
		try {
			String qry = "select u.user_id,u.user_name,u.password,u.designation,u.email_id,u.organization,u.mobile_number as mobile_number,u.personal_contact_number as personal_contact_number,u.landline as landline,u.extension as extension,u.department_fk,"
					+ "u.reporting_to_id_srfk,u.pmis_key_fk,u.user_role_name_fk,u.remarks,u.user_type_fk,u.user_image,department_name,usr.user_name as reporting_to_name "
					+ "FROM \"user\" u " + "LEFT OUTER JOIN department d ON u.department_fk = d.department "
					+ "left outer join \"user\" usr ON u.reporting_to_id_srfk = usr.user_id " + "where u.user_id = ? ";
			int arrSize = 1;
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getUser_role_name_fk())) {
				qry = qry + " and u.user_role_name_fk = ? ";
				arrSize++;
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_fk())) {
				qry = qry + " and u.department_fk = ? ";
				arrSize++;
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getReporting_to_id_srfk())) {
				qry = qry + " and u.reporting_to_id_srfk = ? ";
				arrSize++;
			}

			Object[] pValues = new Object[arrSize];

			int i = 0;

			pValues[i++] = obj.getUser_id();
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getUser_role_name_fk())) {
				pValues[i++] = obj.getUser_role_name_fk();
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_fk())) {
				pValues[i++] = obj.getDepartment_fk();
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getReporting_to_id_srfk())) {
				pValues[i++] = obj.getReporting_to_id_srfk();
			}

			uobj = (User) jdbcTemplate.queryForObject(qry, pValues, new BeanPropertyRowMapper<User>(User.class));

			if (!StringUtils.isEmpty(uobj.getUser_id())) {
				List<User> contarctsList = null;
				String contarct_qry = "select contract_id_fk from contract_executive  where executive_user_id_fk = ?";
				int contarct_arrSize = 1;
				Object[] pValues1 = new Object[contarct_arrSize];
				pValues1[0] = uobj.getUser_id();
				contarctsList = jdbcTemplate.query(contarct_qry, pValues1, new BeanPropertyRowMapper<User>(User.class));
				uobj.setContractExecutivesList(contarctsList);

				List<User> executivesList = null;

				String executivesList_qry =
				        "SELECT sc.contract_id_fk, " +
				        "c.contract_short_name, " +
				        "sc.structure_type_fk " +
				        "FROM structure_contract_responsible_people sc " +
				        "LEFT JOIN contract c ON sc.contract_id_fk = c.contract_id " +
				        "WHERE sc.responsible_people_id_fk = ? " +
				        "GROUP BY sc.contract_id_fk, c.contract_short_name, sc.structure_type_fk";
				int executives_arrSize = 1;
				Object[] pValues2 = new Object[executives_arrSize];
				pValues2[0] = uobj.getUser_id();
				executivesList = jdbcTemplate.query(executivesList_qry, pValues2,
						new BeanPropertyRowMapper<User>(User.class));
				uobj.setExecutivesList(executivesList);
				for (User uObj : uobj.getExecutivesList()) {

				    List<User> structuresList = null;

				    String structure_qry =
				        "SELECT structure_id_fk " +
				        "FROM structure_contract_responsible_people " +
				        "WHERE responsible_people_id_fk = ? " +
				        "AND contract_id_fk = ? " +
				        "AND structure_type_fk = ?";

				    Object[] pValues3 = new Object[3];

				    pValues3[0] = uobj.getUser_id();
				    pValues3[1] = uObj.getContract_id_fk();
				    pValues3[2] = uObj.getStructure_type_fk();

				    structuresList = jdbcTemplate.query(
				        structure_qry,
				        pValues3,
				        new BeanPropertyRowMapper<User>(User.class)
				    );

				    uObj.setStructureExecutivesList(structuresList);
				}

				List<User> riskList = null;
				String risk_qry = "select user_id FROM \"user\"  where designation = ?";
				int risk_arrSize = 1;
				Object[] pValues3 = new Object[risk_arrSize];
				pValues3[0] = uobj.getUser_id();
				riskList = jdbcTemplate.query(risk_qry, pValues3, new BeanPropertyRowMapper<User>(User.class));
				uobj.setRiskExecutivesList(riskList);

				List<User> landList = null;
				String land_qry = "select project_id_fk from land_executives  where executive_user_id_fk = ?";
				int land_arrSize = 1;
				Object[] pValues4 = new Object[land_arrSize];
				pValues4[0] = uobj.getUser_id();
				landList = jdbcTemplate.query(land_qry, pValues4, new BeanPropertyRowMapper<User>(User.class));
				uobj.setLandExecutivesList(landList);

				List<User> utilityList = null;
				String utility_qry = "select project_id_fk from utility_shifting_executives  where executive_user_id_fk = ?";
				int utility_arrSize = 1;
				Object[] pValues5 = new Object[utility_arrSize];
				pValues5[0] = uobj.getUser_id();
				utilityList = jdbcTemplate.query(utility_qry, pValues5, new BeanPropertyRowMapper<User>(User.class));
				uobj.setUtilityExecutivesList(utilityList);

				List<User> rrList = null;
				String rr_qry = "select project_id_fk from rr_executives  where executive_user_id_fk = ?";
				int r_arrSize = 1;
				Object[] pValues6 = new Object[r_arrSize];
				pValues6[0] = uobj.getUser_id();
				rrList = jdbcTemplate.query(rr_qry, pValues6, new BeanPropertyRowMapper<User>(User.class));
				uobj.setRrExecutivesList(rrList);

			}

		} catch (Exception e) {
			e.printStackTrace();
			throw new Exception(e);
		}
		return uobj;
	}

	@Override
	public boolean updateUser(User obj) throws Exception {
		boolean flag = false;

		// TransactionDefinition def = new DefaultTransactionDefinition();
		// TransactionStatus status = transactionManager.getTransaction(def);
		try {
			NamedParameterJdbcTemplate namedParamJdbcTemplate = new NamedParameterJdbcTemplate(
					jdbcTemplate.getDataSource());
			String qry = "UPDATE \"user\" SET user_name=:user_name,designation=:designation,organization=:organization,email_id=:email_id,user_type_fk= :user_type_fk,mobile_number=:mobile_number,personal_contact_number=:personal_contact_number,landline=:landline,extension=:extension,department_fk=:department_fk,reporting_to_id_srfk=:reporting_to_id_srfk,pmis_key_fk=:pmis_key_fk,user_role_name_fk=:user_role_name_fk,user_image=:user_image "
					+ "WHERE user_id = :user_id";
			BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(obj);
			int count = namedParamJdbcTemplate.update(qry, paramSource);
			if (count > 0) {
				flag = true;
				String userId = obj.getUser_id();
				String[] permissions = obj.getPermissions_check();
				

				String qryy = "Update user_module set soft_delete_status = :soft_delete_status"
						+ " where executive_id_fk = :executive_id_fk and module_fk <> 'Others' ";
				obj.setExecutive_id_fk(userId);
				obj.setSoft_delete_status(CommonConstants.INACTIVE);
				paramSource = new BeanPropertySqlParameterSource(obj);
				namedParamJdbcTemplate.update(qryy, paramSource);
				if (permissions != null && permissions.length > 0) {
					String updateModuleStatusSql = """
							UPDATE user_module
							SET soft_delete_status = :soft_delete_status
							WHERE executive_id_fk = :executive_id_fk
							  AND module_fk = :module_fk
							""";

					for (int k = 0; k < permissions.length; k++) {
						String permission = permissions[k];
						String moduleName = getPermissionModuleName(permission);

						if (moduleName == null) {
							continue;
						}

						boolean moduleActive = isPermissionActive(permission);

						obj.setModule_fk(moduleName);
						obj.setExecutive_id_fk(userId);
						obj.setSoft_delete_status(
								moduleActive ? CommonConstants.ACTIVE : CommonConstants.INACTIVE);

						paramSource = new BeanPropertySqlParameterSource(obj);
						namedParamJdbcTemplate.update(updateModuleStatusSql, paramSource);

						// Execution & Monitoring assignments are cleared when inactive.
						if ("Execution &  Monitoring".equals(moduleName)) {
							obj.setResponsible_people_id_fk(userId);

							String deleteStructureMappingsSql = """
									DELETE FROM structure_contract_responsible_people
									WHERE responsible_people_id_fk = :responsible_people_id_fk
									""";
							paramSource = new BeanPropertySqlParameterSource(obj);
							namedParamJdbcTemplate.update(deleteStructureMappingsSql, paramSource);

							if (moduleActive) {
								insertStructureContractMappings(namedParamJdbcTemplate, obj, userId);
							}
						}

						// Other module-specific assignment tables are touched only when Active.
						if (!moduleActive) {
							continue;
						}
						if (!StringUtils.isEmpty(permissions[k]) && permissions[k].contains("Contracts")) {
							int c = 0;
							String contarctIds = obj.getContract_id();
							obj.setDepartment_id_fk(obj.getDepartment_fk());
							String qry1 = "INSERT INTO contract_executive"
									+ "(contract_id_fk,department_id_fk,executive_user_id_fk) VALUES (:contract_id_fk,:department_id_fk,:executive_user_id_fk)";
							obj.setExecutive_user_id_fk(userId);
							if (!StringUtils.isEmpty(contarctIds)) {

								String deleteFilesQry = "delete from contract_executive  where executive_user_id_fk = :executive_user_id_fk";
								User fileObj = new User();
								fileObj.setExecutive_user_id_fk(userId);
								paramSource = new BeanPropertySqlParameterSource(obj);
								namedParamJdbcTemplate.update(deleteFilesQry, paramSource);

								if (contarctIds.contains(",")) {
									String[] values = contarctIds.split(",");
									int arrSz = values.length;
									for (int i = 0; i < arrSz; i++) {
										obj.setContract_id_fk(values[i]);
										paramSource = new BeanPropertySqlParameterSource(obj);
										c = namedParamJdbcTemplate.update(qry1, paramSource);
									}
								} else {
									obj.setContract_id_fk(contarctIds);
									paramSource = new BeanPropertySqlParameterSource(obj);
									c = namedParamJdbcTemplate.update(qry1, paramSource);
								}
							}
						}

						if (!StringUtils.isEmpty(permissions[k]) && permissions[k].contains("Land Acquisition")) {
							int c = 0;
							String workIds = obj.getLand_work();
							String qry1 = "INSERT INTO land_executives"
									+ "(project_id_fk,executive_user_id_fk) VALUES (:project_id_fk,:executive_user_id_fk)";
							obj.setExecutive_user_id_fk(userId);
							if (!StringUtils.isEmpty(workIds)) {
								String deleteFilesQry = "delete from land_executives  where executive_user_id_fk = :executive_user_id_fk";
								User fileObj = new User();
								fileObj.setExecutive_user_id_fk(userId);
								paramSource = new BeanPropertySqlParameterSource(obj);
								namedParamJdbcTemplate.update(deleteFilesQry, paramSource);

								if (workIds.contains(",")) {
									String[] values = workIds.split(",");
									int arrSz = values.length;
									for (int i = 0; i < arrSz; i++) {
										obj.setProject_id_fk(values[i]);
										paramSource = new BeanPropertySqlParameterSource(obj);
										c = namedParamJdbcTemplate.update(qry1, paramSource);
									}
								} else {
									obj.setProject_id_fk(workIds);
									paramSource = new BeanPropertySqlParameterSource(obj);
									c = namedParamJdbcTemplate.update(qry1, paramSource);
								}
							}
						}
						if (!StringUtils.isEmpty(permissions[k]) && permissions[k].contains("Utility Shifting")) {
							int c = 0;
							String workIds = obj.getUs_work();
							String qry1 = "INSERT INTO utility_shifting_executives"
									+ "(project_id_fk,executive_user_id_fk) VALUES (:project_id_fk,:executive_user_id_fk)";
							obj.setExecutive_user_id_fk(userId);
							if (!StringUtils.isEmpty(workIds)) {
								String deleteFilesQry = "delete from utility_shifting_executives  where executive_user_id_fk = :executive_user_id_fk";
								User fileObj = new User();
								fileObj.setExecutive_user_id_fk(userId);
								paramSource = new BeanPropertySqlParameterSource(obj);
								namedParamJdbcTemplate.update(deleteFilesQry, paramSource);
								if (workIds.contains(",")) {
									String[] values = workIds.split(",");
									int arrSz = values.length;
									for (int i = 0; i < arrSz; i++) {
										obj.setProject_id_fk(values[i]);
										paramSource = new BeanPropertySqlParameterSource(obj);
										c = namedParamJdbcTemplate.update(qry1, paramSource);
									}
								} else {
									obj.setProject_id_fk(workIds);
									paramSource = new BeanPropertySqlParameterSource(obj);
									c = namedParamJdbcTemplate.update(qry1, paramSource);
								}
							}

						}
						if (!StringUtils.isEmpty(permissions[k]) && permissions[k].contains("R & R")) {
							int c = 0;
							String workIds = obj.getRr_work();
							String qry1 = "INSERT INTO rr_executives"
									+ "(project_id_fk,executive_user_id_fk) VALUES (:project_id_fk,:executive_user_id_fk)";
							obj.setExecutive_user_id_fk(userId);
							if (!StringUtils.isEmpty(workIds)) {
								String deleteFilesQry = "delete from rr_executives  where executive_user_id_fk = :executive_user_id_fk";
								User fileObj = new User();
								fileObj.setExecutive_user_id_fk(userId);
								paramSource = new BeanPropertySqlParameterSource(obj);
								namedParamJdbcTemplate.update(deleteFilesQry, paramSource);
								if (workIds.contains(",")) {
									String[] values = workIds.split(",");
									int arrSz = values.length;
									for (int i = 0; i < arrSz; i++) {
										obj.setProject_id_fk(values[i]);
										paramSource = new BeanPropertySqlParameterSource(obj);
										c = namedParamJdbcTemplate.update(qry1, paramSource);
									}
								} else {
									obj.setProject_id_fk(workIds);
									paramSource = new BeanPropertySqlParameterSource(obj);
									c = namedParamJdbcTemplate.update(qry1, paramSource);
								}

							}
						}

//						if (!StringUtils.isEmpty(permissions[k])
//								&& permissions[k].contains("Execution &  Monitoring")) {
//							String qry1 = "INSERT INTO structure_contract_responsible_people"
//									+ "( structure_id_fk, contract_id_fk, responsible_people_id_fk) VALUES (:structure_id_fk,:contract_id_fk,:responsible_people_id_fk)";
//							obj.setResponsible_people_id_fk(userId);
//							if (!StringUtils.isEmpty(obj.getContract_ids()) && obj.getContract_ids().length > 0) {
//								String deleteFilesQry = "delete from structure_contract_responsible_people  where responsible_people_id_fk = :responsible_people_id_fk";
//								User fileObj = new User();
//								fileObj.setExecutive_user_id_fk(userId);
//								paramSource = new BeanPropertySqlParameterSource(obj);
//								namedParamJdbcTemplate.update(deleteFilesQry, paramSource);
//
//								int len = obj.getContract_ids().length;
//
//								int size = 0;
//								if (!StringUtils.isEmpty(obj.getContract_ids()) && obj.getContract_ids().length > 0) {
//									obj.setContract_ids(
//											CommonMethods.replaceEmptyByNullInSringArray(obj.getContract_ids()));
//									if (size < obj.getContract_ids().length) {
//										size = obj.getContract_ids().length;
//									}
//								}
//								if (size == 1) {
//									String joined = String.join(",", obj.getStructures());
//									String[] strArray = new String[] { joined };
//									obj.setStructures(strArray);
//								}
//								if (!StringUtils.isEmpty(obj.getStructures()) && obj.getStructures().length > 0) {
//									obj.setStructures(
//											CommonMethods.replaceEmptyByNullInSringArray(obj.getStructures()));
//									if (size < obj.getStructures().length) {
//										size = obj.getStructures().length;
//									}
//								}
//								for (int i = 0; i < size; i++) {
//									List<String> executives = null;
//									if (!StringUtils.isEmpty(obj.getStructures()[i])) {
//										if (obj.getStructures()[i].contains(",")) {
//											executives = new ArrayList<String>(
//													Arrays.asList(obj.getStructures()[i].split(",")));
//										} else {
//											executives = new ArrayList<String>(Arrays.asList(obj.getStructures()[i]));
//										}
//										for (String eObj : executives) {
//											if (!eObj.equals("null") && !StringUtils.isEmpty(obj.getContract_ids()[i])
//													&& !StringUtils.isEmpty(eObj)) {
//												User filesObj = new User();
//												filesObj.setResponsible_people_id_fk(obj.getResponsible_people_id_fk());
//												filesObj.setContract_id_fk(obj.getContract_ids()[i]);
//												filesObj.setStructure_id_fk(Integer.parseInt(eObj));												paramSource = new BeanPropertySqlParameterSource(filesObj);
//												namedParamJdbcTemplate.update(qry1, paramSource);
//											}
//										}
//									}
//
//								}
//
//							}
//						}
						

					}

				}

			}
			// transactionManager.commit(status);
		} catch (Exception e) {
			e.printStackTrace();
			// transactionManager.rollback(status);
			throw new Exception(e);
		}
		return flag;
	}

	@Override
	public boolean deleteUser(User obj) throws Exception {
		// TODO Auto-generated method stub
		return false;
	}

	@Override
	public List<User> getUsersExportList(User obj) throws Exception {
		List<User> objsList = null;
		try {
			String qry = "select u.user_id,u.user_name,u.password,u.designation,u.email_id,u.mobile_number as mobile_number,u.personal_contact_number as personal_contact_number,u.landline as landline,u.extension as extension,u.department_fk,"
					+ "u.reporting_to_id_srfk,u.pmis_key_fk,u.user_role_name_fk,u.remarks,u.user_image,department_name,usr.user_name as reporting_to_name,usr.designation as reporting_to_designation,u.user_type_fk  "
					+ "FROM \"user\" u " + "LEFT OUTER JOIN department d ON u.department_fk = d.department "
					+ "left outer join \"user\" usr ON u.reporting_to_id_srfk = usr.user_id "
					+ "left outer join user_type ut ON u.user_type_fk = ut.user_type "
					+ "where u.user_id is not null and u.user_id <> ?";
			int arrSize = 1;
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getUser_role_name_fk())) {
				qry = qry + " and u.user_role_name_fk = ? ";
				arrSize++;
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_fk())) {
				qry = qry + " and u.department_fk = ? ";
				arrSize++;
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getReporting_to_id_srfk())) {
				qry = qry + " and u.reporting_to_id_srfk = ? ";
				arrSize++;
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getUser_type_fk())) {
				qry = qry + " and u.user_type_fk = ? ";
				arrSize++;
			}
			Object[] pValues = new Object[arrSize];

			int i = 0;
			pValues[i++] = CommonConstants.USER;
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getUser_role_name_fk())) {
				pValues[i++] = obj.getUser_role_name_fk();
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_fk())) {
				pValues[i++] = obj.getDepartment_fk();
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getReporting_to_id_srfk())) {
				pValues[i++] = obj.getReporting_to_id_srfk();
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getUser_type_fk())) {
				pValues[i++] = obj.getUser_type_fk();
			}

			// qry = qry + " order by case when (u.user_id like '%Dummy%') then 0 else 1 end
			// desc,case when (u.user_name like '%user%') then 0 else 1 end desc, case
			// when(u.pmis_key_fk like '%SGS%') then 0 else 1 end desc";
			// qry = qry + "order by u.user_type_fk is null,
			// field(u.user_type_fk,'Management','HOD','DyHOD','Officers ( Jr./Sr. Scale
			// )','Others','Training')";;
			objsList = jdbcTemplate.query(qry, pValues, new BeanPropertyRowMapper<User>(User.class));

		} catch (Exception e) {
			throw new Exception(e);
		}
		return objsList;
	}

	@Override
	public List<User> getReportingToUserId(String reporting_to_id_srfk) throws Exception {
		List<User> objsList = null;
		try {
			String qry = "select user_id FROM \"user\"  where designation = ? ";
			int arrSize = 1;
			Object[] pValues = new Object[arrSize];
			pValues[0] = reporting_to_id_srfk;
			objsList = jdbcTemplate.query(qry, pValues, new BeanPropertyRowMapper<User>(User.class));
		} catch (Exception e) {
			throw new Exception(e);
		}
		return objsList;
	}

	@Override
	public int uploadUsers(List<User> usersList) throws Exception {
		int count = 0;
		int uploadedCount = 0;
		try {
			for (User user : usersList) {

				String userId = checkUserIdExitence(user.getUser_id());
				String user_id = null;
				if (StringUtils.isEmpty(user.getUser_id())) {
					String user_role_code_qry = "select user_role_code from user_role where user_role_name = ? ";
					String user_role_code = (String) jdbcTemplate.queryForObject(user_role_code_qry,
							new Object[] { user.getUser_role_name_fk() }, String.class);
					user_id = getMaxUserId(user_role_code);
				} else {
					user_id = user.getUser_id();
				}
				String department_qry = "select department from department where department_name = ? ";
				String department_id = (String) jdbcTemplate.queryForObject(department_qry,
						new Object[] { user.getDepartment_name() }, String.class);
				user.setDepartment_fk(department_id);
				user.setUser_id(user_id);

				List<User> reporting_to_list = getReportingToUserId(user.getReporting_to_id_srfk());
				if (!StringUtils.isEmpty(reporting_to_list) && reporting_to_list.size() == 1) {
					String reporting_to = reporting_to_list.get(0).getUser_id();
					user.setReporting_to_id_srfk(reporting_to);
					if (StringUtils.isEmpty(userId)) {
						NamedParameterJdbcTemplate namedParamJdbcTemplate = new NamedParameterJdbcTemplate(
								jdbcTemplate.getDataSource());
						String qry = "INSERT INTO \"user\""
								+ "(user_id,user_name,password,designation,email_id,mobile_number,personal_contact_number,landline,extension,department_fk,reporting_to_id_srfk,pmis_key_fk,user_role_name_fk,remarks) "
								+ "VALUES "
								+ "(:user_id,:user_name,:password,:designation,:email_id,:mobile_number,:personal_contact_number,:landline,:extension,:department_fk,:reporting_to_id_srfk,:pmis_key_fk,:user_role_name_fk,:remarks)";
						BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(user);
						count = namedParamJdbcTemplate.update(qry, paramSource);
					} else {
						NamedParameterJdbcTemplate namedParamJdbcTemplate = new NamedParameterJdbcTemplate(
								jdbcTemplate.getDataSource());
						String qry = "UPDATE \"user\" set "
								+ "user_name = :user_name,designation =:designation,email_id =:email_id,mobile_number =:mobile_number,"
								+ "department_fk =:department_fk,reporting_to_id_srfk =:reporting_to_id_srfk,user_role_name_fk =:user_role_name_fk"
								+ " where user_id = :user_id";
						BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(user);
						count = namedParamJdbcTemplate.update(qry, paramSource);
					}
					uploadedCount++;
				} else {
					if (StringUtils.isEmpty(userId)) {
						NamedParameterJdbcTemplate namedParamJdbcTemplate = new NamedParameterJdbcTemplate(
								jdbcTemplate.getDataSource());
						String qry = "INSERT INTO \"user\""
								+ "(user_id,user_name,password,designation,email_id,mobile_number,personal_contact_number,landline,extension,department_fk,reporting_to_id_srfk,pmis_key_fk,user_role_name_fk,remarks) "
								+ "VALUES "
								+ "(:user_id,:user_name,:password,:designation,:email_id,:mobile_number,:personal_contact_number,:landline,:extension,:department_fk,:reporting_to_id_srfk,:pmis_key_fk,:user_role_name_fk,:remarks)";
						BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(user);
						count = namedParamJdbcTemplate.update(qry, paramSource);
					} else {
						NamedParameterJdbcTemplate namedParamJdbcTemplate = new NamedParameterJdbcTemplate(
								jdbcTemplate.getDataSource());
						String qry = "UPDATE \"user\" set "
								+ "user_name = :user_name,designation =:designation,email_id =:email_id,mobile_number =:mobile_number,"
								+ "department_fk =:department_fk,reporting_to_id_srfk =:reporting_to_id_srfk,user_role_name_fk =:user_role_name_fk"
								+ " where user_id = :user_id";
						BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(user);
						count = namedParamJdbcTemplate.update(qry, paramSource);
					}
					uploadedCount++;
				}
			}

			count = usersList.size();
		} catch (Exception e) {
			e.printStackTrace();
			throw new Exception(e);
		}
		return uploadedCount;
	}

	private String checkUserIdExitence(String user_id) throws Exception {
		PreparedStatement stmt = null;
		Connection con = null;
		ResultSet rs = null;
		String userId = null;
		try {
			con = jdbcTemplate.getDataSource().getConnection();
			String maxIdQry = "select user_id FROM \"user\" where user_id = ? ";
			stmt = con.prepareStatement(maxIdQry);
			stmt.setString(1, user_id);
			rs = stmt.executeQuery();
			if (rs.next()) {
				userId = rs.getString("user_id");

			}
		} catch (Exception e) {
			e.printStackTrace();
			throw new Exception(e);
		} finally {
			DBConnectionHandler.closeJDBCResoucrs(con, stmt, rs);
		}
		return userId;
	}

	@Override
	public List<User> getModuleList(User obj) throws Exception {
		List<User> objsList = null;
		try {
			String qry = "select distinct module_name, um.executive_id_fk, um.soft_delete_status from module m"
					+ " left join user_module um on m.module_name = um.module_fk where  soft_delete_status_fk = 'Active' and executive_id_fk = ?  group by module_name, um.executive_id_fk, um.soft_delete_status ";

			int arrSize = 1;
			Object[] pValues = new Object[arrSize];
			int i = 0;
			pValues[i++] = obj.getUser_id();
			objsList = jdbcTemplate.query(qry, pValues, new BeanPropertyRowMapper<User>(User.class));
		} catch (Exception e) {
			throw new Exception(e);
		}
		return objsList;
	}

	@Override
	public List<User> getContractors() {

	    String sql = """
	        SELECT contractor_id,
	               contractor_name
	        FROM contractor
	        ORDER BY contractor_name
	    """;

	    return jdbcTemplate.query(sql, (rs, rowNum) -> {

	        User obj = new User();

	        obj.setUser_id(rs.getString("contractor_id"));
	        obj.setUser_name(rs.getString("contractor_name"));

	        return obj;
	    });
	}


	@Override
	@Transactional
	public void saveRfiPermissions(
	        String userId,
	        String[] rfiTypes,
	        String[] rfiCreate,
	        String[] rfiInspect,
	        String[] rfiVerify,
	        String[] rfiValidate,
	        String[] rfiValidateType,
	        String[] rfiView,
	        String[] rfiContractScope
	) throws Exception {

	    String deleteSql =
	            "DELETE FROM user_permissions " +
	            "WHERE user_id = ? AND module_name = 'RFI'";

	    jdbcTemplate.update(deleteSql, userId);

	    if (rfiTypes == null || rfiTypes.length == 0) {
	        return;
	    }

	    String insertSql =
	            "INSERT INTO user_permissions (" +
	            "user_id, module_name, permission_type, contract_id, " +
	            "can_create, can_inspect, can_verify, can_validate, " +
	            "validate_type, can_view" +
	            ") VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";

	    List<Object[]> batchArgs = new ArrayList<>();

	    for (int i = 0; i < rfiTypes.length; i++) {

	        String permissionType = rfiTypes[i];

	        String contractId = null;
	        if (rfiContractScope != null &&
	                rfiContractScope.length > i) {
	            contractId = rfiContractScope[i];
	        }

	        boolean canCreate = isYes(rfiCreate, i);
	        boolean canInspect = isYes(rfiInspect, i);
	        boolean canVerify = isYes(rfiVerify, i);
	        boolean canValidate = isYes(rfiValidate, i);
	        boolean canView = isYes(rfiView, i);

	        String validateType = null;

	        if (canValidate &&
	                rfiValidateType != null &&
	                rfiValidateType.length > i &&
	                rfiValidateType[i] != null &&
	                !rfiValidateType[i].trim().isEmpty()) {

	            validateType = rfiValidateType[i].trim();
	        }

	        batchArgs.add(new Object[] {
	                userId,
	                "RFI",
	                permissionType,
	                contractId,
	                canCreate,
	                canInspect,
	                canVerify,
	                canValidate,
	                validateType,
	                canView
	        });
	    }

	    jdbcTemplate.batchUpdate(insertSql, batchArgs);
	}
	

	private boolean isYes(String[] arr, int i) {
	    if (arr == null || i >= arr.length || arr[i] == null) return false;
	    return "Y".equalsIgnoreCase(arr[i].trim());
	}

	private boolean contains(String[] arr, String value) {
	    if (arr == null || value == null) {
	        return false;
	    }

	    for (String s : arr) {
	        if (value.equals(s)) {
	            return true;
	        }
	    }

	    return false;
	}

	@Override
	public List<RfiPermissionDTO> getRfiPermissions(String user_id) {

	    NamedParameterJdbcTemplate template =
	            new NamedParameterJdbcTemplate(jdbcTemplate.getDataSource());

	    String sql =
	            "SELECT permission_id, " +
	            "       user_id, " +
	            "       module_name, " +
	            "       permission_type, " +
	            "       contract_id, " +
	            "       can_create, " +
	            "       can_inspect, " +
	            "       can_verify, " +
	            "       can_validate, " +
	            "       validate_type, " +
	            "       can_view " +
	            "FROM user_permissions " +
	            "WHERE user_id = :user_id " +
	            "AND module_name = 'RFI'";

	    MapSqlParameterSource params = new MapSqlParameterSource();
	    params.addValue("user_id", user_id);

	    return template.query(
	            sql,
	            params,
	            new BeanPropertyRowMapper<>(RfiPermissionDTO.class)
	    );
	}
	
	
	
	
	@Override
	public List<StructureContractsDTO> getStructurePermissionContracts()
	        throws Exception {

	    String sql = """
	        SELECT DISTINCT
	            c.contract_id AS contract_id,
	            c.contract_short_name AS contract_short_name
	        FROM contract c
	        INNER JOIN p6_activities p
	            ON p.contract_id_fk = c.contract_id
	        INNER JOIN structure s
	            ON s.structure_id = p.structure_id_fk
	        WHERE s.structure_id IS NOT NULL
	        ORDER BY c.contract_short_name
	        """;

	    return jdbcTemplate.query(sql, (rs, rowNum) ->
	        StructureContractsDTO.builder()
	            .contractId(rs.getString("contract_id"))
	            .contractShortName(rs.getString("contract_short_name"))
	            .build()
	    );
	}
	
	@Override
	public List<StructureTypesDTO> getStructureTypesByContractId(
	        String contractId) throws Exception {

	    String sql = """
	        SELECT DISTINCT
	            st.structure_type AS structure_type_fk,
	            st.structure_type AS structure_type
	        FROM p6_activities p
	        INNER JOIN structure s
	            ON s.structure_id = p.structure_id_fk
	        INNER JOIN structure_type st
	            ON s.structure_type_fk = st.structure_type
	        WHERE p.contract_id_fk = ?
	        ORDER BY st.structure_type
	        """;

	    return jdbcTemplate.query(sql, (rs, rowNum) ->
	        StructureTypesDTO.builder()
	            .structureTypeFk(rs.getString("structure_type_fk"))
	            .structureType(rs.getString("structure_type"))
	            .build(),
	        contractId
	    );
	}
	
	
	@Override
	public List<StructuresDTO> getStructuresByContractAndType(
	        StructureFilterDTO filterDTO) throws Exception {

	    List<String> structureTypes = filterDTO.getStructureTypeFks();

	    if (structureTypes == null || structureTypes.isEmpty()) {
	        return Collections.emptyList();
	    }

	    StringBuilder sql = new StringBuilder();

	    sql.append("""
	        SELECT DISTINCT
	            s.structure_id AS structure_id_fk,
	            s.structure AS structure
	        FROM p6_activities p
	        INNER JOIN structure s
	            ON s.structure_id = p.structure_id_fk
	        WHERE p.contract_id_fk = ?
	          AND s.structure_type_fk IN (
	        """);

	    // Generate placeholders (?, ?, ?) dynamically
	    String placeholders = String.join(
	        ",",
	        Collections.nCopies(structureTypes.size(), "?")
	    );

	    sql.append(placeholders).append(")");
	    sql.append(" ORDER BY s.structure");

	    // Prepare parameters
	    List<Object> params = new ArrayList<>();
	    params.add(filterDTO.getContractId());
	    params.addAll(structureTypes);

	    return jdbcTemplate.query(
	        sql.toString(),
	        params.toArray(),
	        (rs, rowNum) -> StructuresDTO.builder()
	            .structureIdFk(rs.getInt("structure_id_fk"))
	            .structure(rs.getString("structure"))
	            .build()
	    );
	}

	
	

}