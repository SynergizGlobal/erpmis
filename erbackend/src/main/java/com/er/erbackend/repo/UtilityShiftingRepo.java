package com.er.erbackend.repo;

import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import java.util.regex.Pattern;
import java.io.File;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.text.DateFormat;
import org.apache.log4j.Logger;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.jdbc.core.BatchPreparedStatementSetter;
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
import org.springframework.jdbc.core.namedparam.SqlParameterSource;
import com.er.erbackend.DTO.FormHistory;
import com.er.erbackend.DTO.Mail;
import com.er.erbackend.DTO.Messages;
import com.er.erbackend.DTO.UtilityShifting;
import com.er.erbackend.common.CommonConstants;
import com.er.erbackend.common.CommonConstants2;
import com.er.erbackend.common.CommonMethods;
import com.er.erbackend.common.DBConnectionHandler;
import com.er.erbackend.common.DateParser;
import com.er.erbackend.common.EMailSender;
import com.er.erbackend.common.FileUploads;

import jakarta.transaction.Transactional;
@Repository
public class UtilityShiftingRepo implements IUtilityShiftingRepo {
	public static Logger logger = Logger.getLogger(UtilityShiftingRepo.class);
	@Autowired
	private JdbcTemplate jdbcTemplate;
	
	@Autowired
	IFormsHistoryDao formsHistoryDao;
	
	@Override
	public List<UtilityShifting> getImpactedContractsListForUtilityShifting(UtilityShifting obj) throws Exception {

		try {
			StringBuilder qry = new StringBuilder();

			qry.append("SELECT DISTINCT " + "c.contract_id AS contract_id_fk, " + "c.hod_user_id_fk, "
					+ "c.contract_name, " + "c.contract_short_name, " + "c.project_id_fk " + "FROM contract c "
					+ "WHERE c.contract_id IS NOT NULL " + "AND EXISTS ( " + "    SELECT 1 FROM p6_activities a "
					+ "    WHERE a.contract_id_fk = c.contract_id " + ") ");

			List<Object> params = new ArrayList<>();

			// Project filter
			if (obj != null && !StringUtils.isEmpty(obj.getProject_id_fk())) {

				qry.append(" AND c.project_id_fk = ? ");
				params.add(obj.getProject_id_fk());
			}

			// Apply access restrictions for non-IT Admin users
			if (obj != null && !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {

				// Department restriction
				if (!StringUtils.isEmpty(obj.getDepartment_fk())) {

					qry.append(" AND EXISTS ( " + "   SELECT 1 " + "   FROM contract_executive c1 "
							+ "   JOIN \"user\" u " + "     ON u.user_id = c.hod_user_id_fk "
							+ "   WHERE c1.contract_id_fk = c.contract_id " + "     AND c1.department_id_fk = ? "
							+ "     AND u.department_fk = ? " + " ) ");

					params.add(obj.getDepartment_fk());
					params.add(obj.getDepartment_fk());
				}

				// Executive user restriction
				qry.append(" AND EXISTS ( " + "   SELECT 1 " + "   FROM utility_shifting_executives us "
						+ "   WHERE us.project_id_fk = c.project_id_fk " + "     AND us.executive_user_id_fk = ? "
						+ " ) ");

				params.add(obj.getUser_id());
			}

			qry.append(" ORDER BY c.contract_id ASC ");

			return jdbcTemplate.query(qry.toString(), params.toArray(),
					new BeanPropertyRowMapper<UtilityShifting>(UtilityShifting.class));

		} catch (Exception e) {
			logger.error("Error loading impacted contracts for Utility Report", e);
			throw new Exception("Unable to load impacted contracts", e);
		}
	}
	
	@Override
	public List<UtilityShifting> getProjectListFilter(UtilityShifting obj) throws Exception  {
	    List<UtilityShifting> objsList = null;
	    try {
	        String qry = "SELECT DISTINCT i.project_id_fk, p.project_name "
	                + "FROM utility_shifting i "
	                + "LEFT JOIN contract c ON i.impacted_contract_id_fk = c.contract_id "
	                + "LEFT JOIN utility_shifting_executives us ON i.project_id_fk = us.project_id_fk "
	                + "LEFT JOIN project p ON i.project_id_fk = p.project_id "
	                + "WHERE i.project_id_fk IS NOT NULL AND i.project_id_fk <> '' ";

	        List<Object> params = new ArrayList<>();

	        if (!StringUtils.isEmpty(obj.getLocation_name())) {
	            qry += " AND i.location_name = ? ";
	            params.add(obj.getLocation_name());
	        }
	        if (!StringUtils.isEmpty(obj.getUtility_category_fk())) {
	            qry += " AND i.utility_category_fk = ? ";
	            params.add(obj.getUtility_category_fk());
	        }
	        if (!StringUtils.isEmpty(obj.getUtility_type_fk())) {
	            qry += " AND i.utility_type_fk = ? ";
	            params.add(obj.getUtility_type_fk());
	        }
	        if (!StringUtils.isEmpty(obj.getShifting_status_fk())) {
	            qry += " AND i.shifting_status_fk = ? ";
	            params.add(obj.getShifting_status_fk());
	        }
	        if (!StringUtils.isEmpty(obj.getDepartment_fk())) {
	            qry += " AND c.department_fk = ? ";
	            params.add(obj.getDepartment_fk());
	        }
	        if (!CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
	            qry += " AND us.executive_user_id_fk = ? ";
	            params.add(obj.getUser_id());
	        }
	        qry += " ORDER BY p.project_name ";

	        objsList = jdbcTemplate.query(qry, params.toArray(),
	                new BeanPropertyRowMapper<UtilityShifting>(UtilityShifting.class));
	    } catch (Exception e) {
	        throw new Exception(e);
	    }
	    return objsList;
	}

    @Override
	public List<UtilityShifting> getLocationListFilter(UtilityShifting obj) throws Exception {
		List<UtilityShifting> objsList = null;
		try {
			// PostgreSQL: [user] -> "user"
			String qry = "SELECT distinct location_name " + "from utility_shifting i "
					+ "LEFT JOIN contract c on i.impacted_contract_id_fk = c.contract_id "
					+ "left join utility_shifting_executives us on i.project_id_fk = us.project_id_fk  "
					+ "LEFT JOIN \"user\" u on c.hod_user_id_fk = u.user_id "
					+ "where i.project_id_fk is not null and i.project_id_fk <> '' ";

			int arrSize = 0;
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				qry = qry + " and i.project_id_fk = ? ";
				arrSize++;
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {
				qry = qry + " and impacted_contract_id_fk = ? ";
				arrSize++;
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getUtility_category_fk())) {
				qry = qry + " and utility_category_fk = ? ";
				arrSize++;
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getUtility_type_fk())) {
				qry = qry + " and utility_type_fk = ? ";
				arrSize++;
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getShifting_status_fk())) {
				qry = qry + " and shifting_status_fk = ? ";
				arrSize++;
			}

			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_fk())) {
				qry = qry + " and c.department_fk = ? ";
				arrSize++;
			}
			if(!StringUtils.isEmpty(obj) &&  !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
				qry = qry + " and us.executive_user_id_fk = ? ";
				arrSize++;
			}
			qry = qry + " GROUP BY location_name ";

			Object[] pValues = new Object[arrSize];

			int i = 0;
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				pValues[i++] = obj.getProject_id_fk();
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {
				pValues[i++] = obj.getContract_id_fk();
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getUtility_category_fk())) {
				pValues[i++] = obj.getUtility_category_fk();
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getUtility_type_fk())) {
				pValues[i++] = obj.getUtility_type_fk();
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getShifting_status_fk())) {
				pValues[i++] = obj.getShifting_status_fk();
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_fk())) {
				pValues[i++] = obj.getDepartment_fk();
			}
			if(!StringUtils.isEmpty(obj) &&  !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
				pValues[i++] = obj.getUser_id();
			}
			objsList = jdbcTemplate.query(qry, pValues, new BeanPropertyRowMapper<UtilityShifting>(UtilityShifting.class));
		} catch (Exception e) {
			throw new Exception(e);
		}
		return objsList;
	}

    @Override
	public List<UtilityShifting> getUtilityCategoryListFilter(UtilityShifting obj) throws Exception {
		List<UtilityShifting> objsList = null;
		try {
			// PostgreSQL: [user] -> "user"
			String qry = "SELECT utility_category_fk " + "from utility_shifting i "
					+ "LEFT JOIN contract c on i.impacted_contract_id_fk = c.contract_id "
					
					+ "left join utility_shifting_executives us on i.project_id_fk = us.project_id_fk  "
					+ "LEFT JOIN \"user\" u on c.hod_user_id_fk = u.user_id "
					+ "where i.project_id_fk is not null and i.project_id_fk <> '' ";

			int arrSize = 0;
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				qry = qry + " and i.project_id_fk = ? ";
				arrSize++;
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getLocation_name())) {
				qry = qry + " and i.location_name = ? ";
				arrSize++;
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {
				qry = qry + " and impacted_contract_id_fk = ? ";
				arrSize++;
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getUtility_type_fk())) {
				qry = qry + " and utility_type_fk = ? ";
				arrSize++;
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getShifting_status_fk())) {
				qry = qry + " and shifting_status_fk = ? ";
				arrSize++;
			}

			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_fk())) {
				qry = qry + " and c.department_fk = ? ";
				arrSize++;
			}
			if(!StringUtils.isEmpty(obj) &&  !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
				qry = qry + " and us.executive_user_id_fk = ? ";
				arrSize++;
			}
			qry = qry + " GROUP BY utility_category_fk ";

			Object[] pValues = new Object[arrSize];

			int i = 0;
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				pValues[i++] = obj.getProject_id_fk();
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getLocation_name())) {
				pValues[i++] = obj.getLocation_name();
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {
				pValues[i++] = obj.getContract_id_fk();
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getUtility_type_fk())) {
				pValues[i++] = obj.getUtility_type_fk();
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getShifting_status_fk())) {
				pValues[i++] = obj.getShifting_status_fk();
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_fk())) {
				pValues[i++] = obj.getDepartment_fk();
			}
			if(!StringUtils.isEmpty(obj) &&  !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
				pValues[i++] = obj.getUser_id();
			}
			objsList = jdbcTemplate.query(qry, pValues, new BeanPropertyRowMapper<UtilityShifting>(UtilityShifting.class));
		} catch (Exception e) {
			throw new Exception(e);
		}
		return objsList;
	}

    @Override
	public List<UtilityShifting> getUtilityTypeListFilter(UtilityShifting obj) throws Exception {
		List<UtilityShifting> objsList = null;
		try {
			// PostgreSQL: [user] -> "user"
			String qry = "SELECT utility_type_fk " + "from utility_shifting i "
					+ "LEFT JOIN contract c on i.impacted_contract_id_fk = c.contract_id "
					
					+ "left join utility_shifting_executives us on i.project_id_fk = us.project_id_fk  "
					+ "LEFT JOIN \"user\" u on c.hod_user_id_fk = u.user_id "
					+ "where i.project_id_fk is not null and i.project_id_fk <> '' ";

			int arrSize = 0;
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				qry = qry + " and i.project_id_fk = ? ";
				arrSize++;
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getLocation_name())) {
				qry = qry + " and i.location_name = ? ";
				arrSize++;
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {
				qry = qry + " and impacted_contract_id_fk = ? ";
				arrSize++;
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getUtility_category_fk())) {
				qry = qry + " and utility_category_fk = ? ";
				arrSize++;
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getShifting_status_fk())) {
				qry = qry + " and shifting_status_fk = ? ";
				arrSize++;
			}

			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_fk())) {
				qry = qry + " and c.department_fk = ? ";
				arrSize++;
			}
			if(!StringUtils.isEmpty(obj) &&  !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
				qry = qry + " and us.executive_user_id_fk = ? ";
				arrSize++;
			}
			qry = qry + " GROUP BY utility_type_fk ";

			Object[] pValues = new Object[arrSize];

			int i = 0;
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				pValues[i++] = obj.getProject_id_fk();
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getLocation_name())) {
				pValues[i++] = obj.getLocation_name();
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {
				pValues[i++] = obj.getContract_id_fk();
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getUtility_category_fk())) {
				pValues[i++] = obj.getUtility_category_fk();
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getShifting_status_fk())) {
				pValues[i++] = obj.getShifting_status_fk();
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_fk())) {
				pValues[i++] = obj.getDepartment_fk();
			}
			if(!StringUtils.isEmpty(obj) &&  !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
				pValues[i++] = obj.getUser_id();
			}
			objsList = jdbcTemplate.query(qry, pValues, new BeanPropertyRowMapper<UtilityShifting>(UtilityShifting.class));
		} catch (Exception e) {
			throw new Exception(e);
		}
		return objsList;
	}

    @Override
	public List<UtilityShifting> getUtilityStatusListFilter(UtilityShifting obj) throws Exception {
		List<UtilityShifting> objsList = null;
		try {
			// PostgreSQL: [user] -> "user"
			String qry = "SELECT shifting_status_fk " + "from utility_shifting i "
					+ "LEFT JOIN contract c on i.impacted_contract_id_fk = c.contract_id "
					
					+ "left join utility_shifting_executives us on i.project_id_fk = us.project_id_fk  "
					+ "LEFT JOIN \"user\" u on c.hod_user_id_fk = u.user_id "
					+ "where i.project_id_fk is not null and i.project_id_fk <> '' ";

			int arrSize = 0;
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				qry = qry + " and i.project_id_fk = ? ";
				arrSize++;
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getLocation_name())) {
				qry = qry + " and i.location_name = ? ";
				arrSize++;
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {
				qry = qry + " and impacted_contract_id_fk = ? ";
				arrSize++;
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getUtility_category_fk())) {
				qry = qry + " and utility_category_fk = ? ";
				arrSize++;
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getUtility_type_fk())) {
				qry = qry + " and utility_type_fk = ? ";
				arrSize++;
			}
			

			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_fk())) {
				qry = qry + " and c.department_fk = ? ";
				arrSize++;
			}
			if(!StringUtils.isEmpty(obj) &&  !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
				qry = qry + " and us.executive_user_id_fk = ? ";
				arrSize++;
			}
			qry = qry + " GROUP BY shifting_status_fk ";

			Object[] pValues = new Object[arrSize];

			int i = 0;
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				pValues[i++] = obj.getProject_id_fk();
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getLocation_name())) {
				pValues[i++] = obj.getLocation_name();
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {
				pValues[i++] = obj.getContract_id_fk();
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getUtility_category_fk())) {
				pValues[i++] = obj.getUtility_category_fk();
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getUtility_type_fk())) {
				pValues[i++] = obj.getUtility_type_fk();
			}
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_fk())) {
				pValues[i++] = obj.getDepartment_fk();
			}
			if(!StringUtils.isEmpty(obj) &&  !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
				pValues[i++] = obj.getUser_id();
			}
			objsList = jdbcTemplate.query(qry, pValues, new BeanPropertyRowMapper<UtilityShifting>(UtilityShifting.class));
		} catch (Exception e) {
			throw new Exception(e);
		}
		return objsList;
	}
    @Override
    public List<UtilityShifting> getHodListForUtilityShifting(UtilityShifting obj)
            throws Exception {

        List<UtilityShifting> objsList = new ArrayList<>();

        try {

            boolean applyFilter = obj != null
                    && obj.getProject_id_fk() != null
                    && !obj.getProject_id_fk().trim().isEmpty()
                    && obj.getExecution_agency_fk() != null
                    && !obj.getExecution_agency_fk().trim().isEmpty();

            String qry =
                    "SELECT DISTINCT " +
                    "u.user_id AS hod_user_id_fk, " +
                    "u.user_name, " +
                    "u.designation, " +
                    "u.department_fk, " +

                    "CASE u.designation " +
                    "WHEN 'ED Civil' THEN 1 " +
                    "WHEN 'CPM I' THEN 2 " +
                    "WHEN 'CPM II' THEN 3 " +
                    "WHEN 'CPM III' THEN 4 " +
                    "WHEN 'CPM V' THEN 5 " +
                    "WHEN 'CE' THEN 6 " +
                    "WHEN 'ED S&T' THEN 7 " +
                    "WHEN 'CSTE' THEN 8 " +
                    "WHEN 'GM Electrical' THEN 9 " +
                    "WHEN 'CEE Project I' THEN 10 " +
                    "WHEN 'CEE Project II' THEN 11 " +
                    "WHEN 'ED Finance & Planning' THEN 12 " +
                    "WHEN 'AGM Civil' THEN 13 " +
                    "WHEN 'DyCPM Civil' THEN 14 " +
                    "WHEN 'DyCPM III' THEN 15 " +
                    "WHEN 'DyCPM V' THEN 16 " +
                    "WHEN 'DyCE EE' THEN 17 " +
                    "WHEN 'DyCE Badlapur' THEN 18 " +
                    "WHEN 'DyCPM Pune' THEN 19 " +
                    "WHEN 'DyCE Proj' THEN 20 " +
                    "WHEN 'DyCEE I' THEN 21 " +
                    "WHEN 'DyCEE Projects' THEN 22 " +
                    "WHEN 'DyCEE PSI' THEN 23 " +
                    "WHEN 'DyCSTE I' THEN 24 " +
                    "WHEN 'DyCSTE IT' THEN 25 " +
                    "WHEN 'DyCSTE Projects' THEN 26 " +
                    "WHEN 'XEN Consultant' THEN 27 " +
                    "WHEN 'AEN Adhoc' THEN 28 " +
                    "WHEN 'AEN Project' THEN 29 " +
                    "WHEN 'AEN P-Way' THEN 30 " +
                    "WHEN 'AEN' THEN 31 " +
                    "WHEN 'Sr Manager Signal' THEN 32 " +
                    "WHEN 'Manager Signal' THEN 33 " +
                    "WHEN 'Manager Civil' THEN 34 " +
                    "WHEN 'Manager OHE' THEN 35 " +
                    "WHEN 'Manager GS' THEN 36 " +
                    "WHEN 'Manager Finance' THEN 37 " +
                    "WHEN 'Planning Manager' THEN 38 " +
                    "WHEN 'Manager Project' THEN 39 " +
                    "WHEN 'Manager' THEN 40 " +
                    "WHEN 'SSE' THEN 41 " +
                    "WHEN 'SSE Project' THEN 42 " +
                    "WHEN 'SSE Works' THEN 43 " +
                    "WHEN 'SSE Drg' THEN 44 " +
                    "WHEN 'SSE BR' THEN 45 " +
                    "WHEN 'SSE P-Way' THEN 46 " +
                    "WHEN 'SSE OHE' THEN 47 " +
                    "WHEN 'SPE' THEN 48 " +
                    "WHEN 'PE' THEN 49 " +
                    "WHEN 'JE' THEN 50 " +
                    "WHEN 'Demo-HOD-Elec' THEN 51 " +
                    "WHEN 'Demo-HOD-Engg' THEN 52 " +
                    "WHEN 'Demo-HOD-S&T' THEN 53 " +
                    "ELSE 999 END AS designation_order " +

                    "FROM \"user\" u " +
                    "LEFT JOIN department d ON u.department_fk = d.department " +

                    "WHERE u.user_type_fk = ? " +

                    "AND ( ? = FALSE OR EXISTS ( " +
                    "    SELECT 1 " +
                    "    FROM utility_shifting us " +
                    "    WHERE us.hod_user_id_fk = u.user_id " +
                    "    AND us.project_id_fk = ? " +
                    "    AND us.execution_agency_fk = ? " +
                    ") ) " +

                    "ORDER BY designation_order ASC, u.user_name ASC";

            Object[] pValues = new Object[] {
                    CommonConstants.USER_TYPE_HOD,
                    applyFilter,
                    applyFilter ? obj.getProject_id_fk().trim() : "",
                    applyFilter ? obj.getExecution_agency_fk().trim() : ""
            };

           
            objsList = jdbcTemplate.query(
                    qry,
                    pValues,
                    new BeanPropertyRowMapper<UtilityShifting>(UtilityShifting.class)
            );

        } catch (Exception e) {
            e.printStackTrace();
            throw e;
        }

        return objsList;
    }
//	@Override
//	public List<UtilityShifting> getReqStageList(UtilityShifting obj) throws Exception {
//		List<UtilityShifting> objsList = null;
//		try {
//			// PostgreSQL: [user] -> "user"
//			String qry ="select distinct a.component as requirement_stage_fk "
//					+ "from p6_activities a "
//					+ "left join contract c on c.contract_id = a.contract_id_fk "
//					+ "left join contract_executive c1 on c1.contract_id_fk = c.contract_id "
//					+ "left join utility_shifting u1 on u1.project_id_fk = c.project_id_fk  "
//					+ "left join utility_shifting_executives us on u1.project_id_fk = us.project_id_fk  "					
//					+ "LEFT JOIN \"user\" u ON c.hod_user_id_fk= u.user_id "
//					+ "where a.component is not null ";
//			
//			int arrSize = 0;	
//			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getImpacted_contract_id_fk())) {
//				qry = qry + " and a.contract_id_fk = ? ";
//				arrSize++;
//			}
//			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
//				qry = qry + " and c.project_id_fk = ? ";
//				arrSize++;
//			}
//			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
//				qry = qry + " and project_id_fk = ? ";
//				arrSize++;
//			}			
//			if(!StringUtils.isEmpty(obj) &&  !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) 
//			{			
//				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_fk())) {
//					qry = qry + " and c1.department_id_fk = ? and u.department_fk = ? ";
//					arrSize++;
//					arrSize++;
//				}
//				qry = qry + " and us.executive_user_id_fk = ? ";
//				arrSize++;				
//			}			
//			qry = qry + " order by a.component asc";
//			
//			Object[] pValues = new Object[arrSize];
//			
//			int i = 0;	
//			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getImpacted_contract_id_fk())) {
//				pValues[i++] = obj.getImpacted_contract_id_fk();
//			}
//			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
//				pValues[i++] = obj.getProject_id_fk();
//			}
//			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
//				pValues[i++] = obj.getProject_id_fk();
//			}				
//			if(!StringUtils.isEmpty(obj) &&  !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) 
//			{			
//				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_fk())) {
//					pValues[i++] = obj.getDepartment_fk();
//					pValues[i++] = obj.getDepartment_fk();
//				
//				}
//				pValues[i++] = obj.getUser_id();
//			}			
//				
//			objsList = jdbcTemplate.query( qry,pValues, new BeanPropertyRowMapper<UtilityShifting>(UtilityShifting.class));
//				
//		}catch(Exception e){ 
//			throw new Exception(e);
//		}
//		return objsList;
//	}
	@Override
	public List<UtilityShifting> getReqStageList(UtilityShifting obj) throws Exception {
	    try {
	        StringBuilder qry = new StringBuilder(
	            "select distinct a.component as requirement_stage_fk "
	          + "from p6_activities a where a.component is not null ");
	        List<Object> params = new ArrayList<>();
	        appendActivityFilters(qry, params, obj);
	        qry.append(" order by a.component asc");
	        return jdbcTemplate.query(qry.toString(), params.toArray(),
	                new BeanPropertyRowMapper<>(UtilityShifting.class));
	    } catch (Exception e) {
	        throw new Exception(e);
	    }
	}
	private void appendActivityFilters(StringBuilder qry, List<Object> params, UtilityShifting obj) {
	    if (obj == null) return;

	    if (!StringUtils.isEmpty(obj.getProject_id_fk())) {
	        qry.append(" and exists (select 1 from contract c "
	                 + "where c.contract_id = a.contract_id_fk and c.project_id_fk = ?) ");
	        params.add(obj.getProject_id_fk());
	    }
	    if (!CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
	        if (!StringUtils.isEmpty(obj.getDepartment_fk())) {
	            qry.append(" and exists (select 1 from contract c "
	                     + "join contract_executive c1 on c1.contract_id_fk = c.contract_id "
	                     + "join \"user\" u on u.user_id = c.hod_user_id_fk "
	                     + "where c.contract_id = a.contract_id_fk "
	                     + "and c1.department_id_fk = ? and u.department_fk = ?) ");
	            params.add(obj.getDepartment_fk());
	            params.add(obj.getDepartment_fk());
	        }
	        qry.append(" and exists (select 1 from contract c "
	                 + "join utility_shifting u1 on u1.project_id_fk = c.project_id_fk "
	                 + "join utility_shifting_executives us on us.project_id_fk = u1.project_id_fk "
	                 + "where c.contract_id = a.contract_id_fk and us.executive_user_id_fk = ?) ");
	        params.add(obj.getUser_id());
	    }
	}
//	@Override
//	public List<UtilityShifting> getImpactedElementList(UtilityShifting obj) throws Exception {
//		List<UtilityShifting> objsList = null;
//		try {
//			// PostgreSQL: [user] -> "user"
//			String qry ="select distinct a.component_id as impacted_element "
//					+ "from p6_activities a "
//					+ "left join contract c on c.contract_id = a.contract_id_fk "
//					+ "left join contract_executive c1 on c1.contract_id_fk = c.contract_id "
//					+ "left join utility_shifting u1 on u1.project_id_fk = c.project_id_fk  "
//					+ "left join utility_shifting_executives us on u1.project_id_fk = us.project_id_fk  "					
//					+ "LEFT JOIN \"user\" u ON c.hod_user_id_fk= u.user_id "
//					+ "where a.component_id is not null ";
//			
//			int arrSize = 0;	
//			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getRequirement_stage_fk())) {
//				qry = qry + " and a.component = ? ";
//				arrSize++;
//			}
//			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getImpacted_contract_id_fk())) {
//				qry = qry + " and a.contract_id_fk = ? ";
//				arrSize++;
//			}
//			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
//				qry = qry + " and c.project_id_fk = ? ";
//				arrSize++;
//			}
//			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
//				qry = qry + "and project_id_fk = ? ";
//				arrSize++;
//			}			
//			if(!StringUtils.isEmpty(obj) &&  !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) 
//			{			
//				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_fk())) {
//					qry = qry + " and c1.department_id_fk = ? and u.department_fk = ? ";
//					arrSize++;
//					arrSize++;
//				}
//				qry = qry + " and us.executive_user_id_fk = ? ";
//				arrSize++;				
//			}			
//			qry = qry + " order by a.component_id asc";
//			
//			Object[] pValues = new Object[arrSize];
//			
//			int i = 0;	
//			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getRequirement_stage_fk())) {
//				pValues[i++] = obj.getRequirement_stage_fk();
//			}
//			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getImpacted_contract_id_fk())) {
//				pValues[i++] = obj.getImpacted_contract_id_fk();
//			}
//			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
//				pValues[i++] = obj.getProject_id_fk();
//			}
//			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
//				pValues[i++] = obj.getProject_id_fk();
//			}				
//			if(!StringUtils.isEmpty(obj) &&  !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) 
//			{			
//				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_fk())) {
//					pValues[i++] = obj.getDepartment_fk();
//					pValues[i++] = obj.getDepartment_fk();
//				
//				}
//				pValues[i++] = obj.getUser_id();
//			}			
//				
//			objsList = jdbcTemplate.query( qry,pValues, new BeanPropertyRowMapper<UtilityShifting>(UtilityShifting.class));
//				
//		}catch(Exception e){ 
//			throw new Exception(e);
//		}
//		return objsList;
//	}
	
	
	@Override
	public List<UtilityShifting> getImpactedElementList(UtilityShifting obj) throws Exception {
	    try {
	        StringBuilder qry = new StringBuilder(
	            "select distinct a.component_id as impacted_element "
	          + "from p6_activities a where a.component_id is not null ");
	        List<Object> params = new ArrayList<>();
	        appendActivityFilters(qry, params, obj);
	        qry.append(" order by a.component_id asc");
	        return jdbcTemplate.query(qry.toString(), params.toArray(),
	                new BeanPropertyRowMapper<>(UtilityShifting.class));
	    } catch (Exception e) {
	        throw new Exception(e);
	    }
	}
	@Override
	public List<UtilityShifting> getProjectsListForUtilityShifting(UtilityShifting obj) throws Exception {
		List<UtilityShifting> objsList = new ArrayList<UtilityShifting>();
		try {
			String qry = "select distinct project_id as project_id_fk,project_name "
					+ "from project p "
					+ "left join utility_shifting u on u.project_id_fk = p.project_id  "
					+ "left join utility_shifting_executives us on u.project_id_fk = us.project_id_fk  "
					+ "where project_id is not null ";
					
			int arrSize = 0;
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				qry = qry + "and project_id_fk = ? ";
				arrSize++;
			}
			if(!StringUtils.isEmpty(obj) &&  !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
				qry = qry + " and us.executive_user_id_fk = ? ";
				arrSize++;
			}			
			
			
			qry = qry + " order by project_id  asc";
			
			Object[] pValues = new Object[arrSize];
			
			int i = 0;
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				pValues[i++] = obj.getProject_id_fk();
			}	
			if(!StringUtils.isEmpty(obj) &&  !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
				pValues[i++] = obj.getUser_id();
			}			
			
			objsList = jdbcTemplate.query( qry, pValues, new BeanPropertyRowMapper<UtilityShifting>(UtilityShifting.class));
			
		}catch(Exception e){ 
			e.printStackTrace();
			throw new Exception(e);
		}
		return objsList;
	}
	@Override
	public List<UtilityShifting> getContractsListForUtilityShifting(UtilityShifting obj) throws Exception {
		List<UtilityShifting> objsList = null;
		try {
			// PostgreSQL: [user] -> "user"
			String qry ="select distinct c.contract_id as contract_id_fk,c.hod_user_id_fk,c.contract_name,c.contract_short_name,c.project_id_fk "
					+ "from contract c "
					+ "left join contract_executive c1 on c1.contract_id_fk = c.contract_id "
					+ "left join utility_shifting u1 on u1.project_id_fk = c.project_id_fk  "
					+ "left join utility_shifting_executives us on u1.project_id_fk = us.project_id_fk  "					
					+ "LEFT JOIN \"user\" u ON c.hod_user_id_fk= u.user_id "
					+ "where c.contract_id is not null ";
			
			int arrSize = 0;			
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				qry = qry + " and c.project_id_fk = ? ";
				arrSize++;
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				qry = qry + "and project_id_fk = ? ";
				arrSize++;
			}			
			if(!StringUtils.isEmpty(obj) &&  !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) 
			{			
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_fk())) {
					qry = qry + " and c1.department_id_fk = ? and u.department_fk = ? ";
					arrSize++;
					arrSize++;
				}
				qry = qry + " and us.executive_user_id_fk = ? ";
				arrSize++;				
			}			
			qry = qry + " order by c.contract_id asc";
			
			Object[] pValues = new Object[arrSize];
			
			int i = 0;			
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				pValues[i++] = obj.getProject_id_fk();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				pValues[i++] = obj.getProject_id_fk();
			}				
			if(!StringUtils.isEmpty(obj) &&  !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) 
			{			
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getDepartment_fk())) {
					pValues[i++] = obj.getDepartment_fk();
					pValues[i++] = obj.getDepartment_fk();
				
				}
				pValues[i++] = obj.getUser_id();
			}			
				
			objsList = jdbcTemplate.query( qry,pValues, new BeanPropertyRowMapper<UtilityShifting>(UtilityShifting.class));
				
		}catch(Exception e){ 
			throw new Exception(e);
		}
		return objsList;
	}
	@Override
	public List<UtilityShifting> getUtilityTypeList(UtilityShifting obj) throws Exception {
		List<UtilityShifting> objsList = null;
		try {
			String qry = "SELECT utility_type as utility_type_fk FROM utility_type order by utility_type";
			objsList = jdbcTemplate.query( qry, new BeanPropertyRowMapper<UtilityShifting>(UtilityShifting.class));			
		}catch(Exception e){ 
			throw new Exception(e);
		}
		return objsList;
	}
	@Override
	public List<UtilityShifting> getUtilityCategoryList(UtilityShifting obj) throws Exception {
		List<UtilityShifting> objsList = null;
		try {
			String qry = "SELECT utility_category as utility_category_fk FROM utility_category order by utility_category";
			objsList = jdbcTemplate.query( qry, new BeanPropertyRowMapper<UtilityShifting>(UtilityShifting.class));			
		}catch(Exception e){ 
			throw new Exception(e);
		}
		return objsList;
	}
	@Override
	public List<UtilityShifting> getUtilityExecutionAgencyList(UtilityShifting obj) throws Exception {
		List<UtilityShifting> objsList = null;
		try {
			String qry = "SELECT execution_agency as execution_agency_fk FROM utility_execution_agency order by execution_agency";
			objsList = jdbcTemplate.query( qry, new BeanPropertyRowMapper<UtilityShifting>(UtilityShifting.class));			
		}catch(Exception e){ 
			throw new Exception(e);
		}
		return objsList;
	}
	@Override
	public List<UtilityShifting> getImpactedContractList(UtilityShifting obj) throws Exception {
		List<UtilityShifting> objsList = null;
		try {
			String qry = "SELECT execution_agency as execution_agency_fk FROM utility_execution_agency order by execution_agency";
			objsList = jdbcTemplate.query( qry, new BeanPropertyRowMapper<UtilityShifting>(UtilityShifting.class));			
		}catch(Exception e){ 
			throw new Exception(e);
		}
		return objsList;
	}
	@Override
	public List<UtilityShifting> getRequirementStageList(UtilityShifting obj) throws Exception {
		List<UtilityShifting> objsList = null;
		try {
			String qry = "SELECT requirement_stage as requirement_stage_fk FROM utility_requirement_stage order by requirement_stage";
			objsList = jdbcTemplate.query( qry, new BeanPropertyRowMapper<UtilityShifting>(UtilityShifting.class));			
		}catch(Exception e){ 
			throw new Exception(e);
		}
		return objsList;
	}
	@Override
	public List<UtilityShifting> getUnitListForUtilityShifting(UtilityShifting obj) throws Exception {
		List<UtilityShifting> objsList = null;
		try {
			String qry = "SELECT unit as unit_fk FROM unit order by unit";
			objsList = jdbcTemplate.query( qry, new BeanPropertyRowMapper<UtilityShifting>(UtilityShifting.class));			
		}catch(Exception e){ 
			throw new Exception(e);
		}
		return objsList;
	}
	@Override
	public List<UtilityShifting> getUtilityTypeListForUtilityShifting(UtilityShifting obj) throws Exception {
		List<UtilityShifting> objsList = null;
		try {
			String qry = "SELECT utility_shifting_file_type FROM utility_shifting_file_type order by utility_shifting_file_type";
			objsList = jdbcTemplate.query( qry, new BeanPropertyRowMapper<UtilityShifting>(UtilityShifting.class));			
		}catch(Exception e){ 
			throw new Exception(e);
		}
		return objsList;
	}
	@Override
	public List<UtilityShifting> getStatusListForUtilityShifting(UtilityShifting obj) throws Exception {
		List<UtilityShifting> objsList = null;
		try {
			String qry = "SELECT status as shifting_status_fk FROM utility_status order by status";
			objsList = jdbcTemplate.query( qry, new BeanPropertyRowMapper<UtilityShifting>(UtilityShifting.class));			
		}catch(Exception e){ 
			throw new Exception(e);
		}
		return objsList;
	}
	@Override
	public boolean addUtilityShifting(UtilityShifting obj) throws Exception {
	    boolean flag = false;
	    String utility_shifting_id = null;		
	    try {
	        NamedParameterJdbcTemplate template = new NamedParameterJdbcTemplate(jdbcTemplate.getDataSource());
	        String USID = getAutoGeneratedUSId(obj);

	        String qry =
	                "INSERT INTO utility_shifting ( " +
	                "utility_shifting_id, project_id_fk, identification, location_name, reference_number, " +
	                "utility_description, utility_type_fk, utility_category_fk, owner_name, execution_agency_fk, " +
	                "contract_id_fk, start_date, scope, completed, shifting_status_fk, shifting_completion_date, " +
	                "remarks, latitude, longitude, impacted_contract_id_fk, requirement_stage_fk, " +
	                "planned_completion_date, unit_fk, hod_user_id_fk, custodian, executed_by, " +
	                "impacted_element, affected_structures, chainage, " +
	                "created_by, created_date" +
	                ") VALUES ( " +
	                "'" + USID + "', :project_id_fk, NULLIF(:identification,'')::date, :location_name, :reference_number, " +
	                ":utility_description, :utility_type_fk, :utility_category_fk, :owner_name, :execution_agency_fk, " +
	                ":contract_id_fk, NULLIF(:start_date,'')::date, NULLIF(:scope,'')::double precision, NULLIF(:completed,'')::double precision, :shifting_status_fk, NULLIF(:shifting_completion_date,'')::date, " +
	                ":remarks, NULLIF(:latitude,'')::double precision, NULLIF(:longitude,'')::double precision, :impacted_contract_id_fk, :requirement_stage_fk, " +
	                "NULLIF(:planned_completion_date,'')::date, :unit_fk, :hod_user_id_fk, :custodian, :executed_by, " +
	                ":impacted_element, :affected_structures, NULLIF(:chainage,''), " +
	                ":created_by_user_id_fk, CURRENT_TIMESTAMP" +
	                ") RETURNING id";

	        BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(obj);		 
	        KeyHolder keyHolder = new GeneratedKeyHolder();
	        // PostgreSQL: no column-name array needed now that RETURNING id is explicit
	        int count = template.update(qry, paramSource, keyHolder);
	        if(count > 0) {
	            // PostgreSQL: generated key can come back as Long/BigDecimal rather than Integer,
	            // so read it defensively via Number instead of forcing .intValue() on a possibly-null Integer
	            Number generatedId = (Number) keyHolder.getKeys().get("id");
	            utility_shifting_id = String.valueOf(generatedId.intValue());
	            obj.setUtility_shifting_id(utility_shifting_id);
	            flag = true;
	            if(flag) 
	            {
	                if(!StringUtils.isEmpty(obj.getProgress_dates()) && obj.getProgress_dates().length > 0) {
	                    obj.setProgress_dates(CommonMethods.replaceEmptyByNullInSringArray(obj.getProgress_dates()));
	                }
	                if(!StringUtils.isEmpty(obj.getProgress_of_works()) && obj.getProgress_of_works().length > 0) {
	                    obj.setProgress_of_works(CommonMethods.replaceEmptyByNullInSringArray(obj.getProgress_of_works()));
	                }
	                
	                String[] progressDates = obj.getProgress_dates();
	                String[] progressOfWorks = obj.getProgress_of_works();					
	                
	                String insertQry = "INSERT INTO utility_shifting_progress"
	                        + "(progress_date, progress_of_work, utility_shifting_id)"
	                        + "VALUES"
	                        + "(?::date, ?, ?)";
	                
	                int[] counts = jdbcTemplate.batchUpdate(insertQry,
	                        new BatchPreparedStatementSetter() {			                 
	                            @Override
	                            public void setValues(PreparedStatement ps, int i) throws SQLException {	
	                                int k = 1;
	                                ps.setString(k++, progressDates.length > 0 ? DateParser.parse(progressDates[i]) : null);
	                                ps.setString(k++, progressOfWorks.length > 0 ? progressOfWorks[i] : null);
	                                ps.setString(k++, USID);
	                            }
	                            @Override  
	                            public int getBatchSize() {		                	
	                                int arraySize = 0;
	                                if(!StringUtils.isEmpty(obj.getProgress_dates()) && obj.getProgress_dates().length > 0) {
	                                    obj.setProgress_dates(CommonMethods.replaceEmptyByNullInSringArray(obj.getProgress_dates()));
	                                    if(arraySize < obj.getProgress_dates().length) {
	                                        arraySize = obj.getProgress_dates().length;
	                                    }
	                                }
	                                if(!StringUtils.isEmpty(obj.getProgress_of_works()) && obj.getProgress_of_works().length > 0) {
	                                    obj.setProgress_of_works(CommonMethods.replaceEmptyByNullInSringArray(obj.getProgress_of_works()));
	                                    if(arraySize < obj.getProgress_of_works().length) {
	                                        arraySize = obj.getProgress_of_works().length;
	                                    }
	                                }
	                                return arraySize;
	                            }
	                        });	

	                if(obj.getAttachment_file_types() != null && obj.getAttachment_file_types().length > 0
	                        && obj.getAttachmentNames() != null && obj.getAttachmentNames().length > 0){
	                    
	                    String fileQry = "INSERT INTO utility_shifting_files (name,attachment,utility_shifting_id,utility_shifting_file_type_fk)VALUES(:name,:attachment,:utility_shifting_id,:utility_shifting_file_type)";
	                    
	                    List<MultipartFile> issueFiles = obj.getUtilityShiftingFiles();

	                    String[] Attachmentfiletypes = obj.getAttachment_file_types();
	                    String[] AttachmentNames = obj.getAttachmentNames();
	                    
	                    int m=0;
	                    if (issueFiles != null) {
	                    for (MultipartFile multipartFile : issueFiles) {
	                        if (null != multipartFile && !multipartFile.isEmpty()){
	                            String saveDirectory = CommonConstants2.UTILITY_SHIFTING_FILE_SAVING_PATH;
	                            String fileName = multipartFile.getOriginalFilename();
	                            DateFormat df = new SimpleDateFormat("ddMMYY-HHmm");
	                            String fileName_new = "UtilityShifting-"+obj.getUtility_shifting_id() +"-"+ df.format(new Date()) +"."+ fileName.split("\\.")[1];
	                            FileUploads.singleFileSaving(multipartFile, saveDirectory, fileName_new);
	                            
	                            UtilityShifting fileObj = new UtilityShifting();
	                            fileObj.setName(AttachmentNames[m]);
	                            fileObj.setAttachment(fileName_new);
	                            fileObj.setUtility_shifting_id(obj.getUtility_shifting_id());
	                            fileObj.setUtility_shifting_file_type(Attachmentfiletypes[m]);
	                            paramSource = new BeanPropertySqlParameterSource(fileObj);	
	                            template.update(fileQry, paramSource);
	                        }
	                        m++;
	                    }
	                }}
	                FormHistory formHistory = new FormHistory();
	                formHistory.setCreated_by_user_id_fk(obj.getCreated_by_user_id_fk());
	                formHistory.setUser(obj.getDesignation()+" - "+obj.getUser_name());
	                formHistory.setModule_name_fk("Utility Shifting");
	                formHistory.setForm_name("Add Utility Shifting");
	                formHistory.setForm_action_type("Add");
	                formHistory.setForm_details("New Utility Shifting "+USID + " Created");
	                formHistory.setProject_id_fk(obj.getProject_id_fk());
	                formHistory.setContract_id_fk(obj.getContract_id_fk());
	                
	                boolean history_flag = formsHistoryDao.saveFormHistory(formHistory);
	                /********************************************************************************/
	                String messageQry = "INSERT INTO messages (message,user_id_fk,redirect_url,created_date,message_type)"
	                        + "VALUES" + "(:message,:user_id_fk,:redirect_url,CURRENT_TIMESTAMP,:message_type)";	
	                String executives=getUtilityExecutives(obj.getProject_id_fk());
	                String executivesEmail=getUtilityExecutivesEmail(obj.getProject_id_fk());
	                
	                if(!StringUtils.isEmpty(executives)) {

	                    String [] SplitStr=executives.split(",");
	                    String [] SplitEmail=executivesEmail.split(",");
	                        
	                    for(int i=0;i<SplitStr.length;i++)
	                    {
	                        Messages msgObj = new Messages();
	                        msgObj.setUser_id_fk(SplitStr[i]);
	                        msgObj.setMessage("A new Utility Shifting against "+obj.getProject_id_fk()+" has been added");
	                        msgObj.setRedirect_url("/get-utility-shifting/"+USID);
	                        msgObj.setMessage_type("Utility Shifting");	
	                        BeanPropertySqlParameterSource paramSource1 = new BeanPropertySqlParameterSource(msgObj);
	                        template.update(messageQry, paramSource1);						
	                    }
	                    
	                    Messages msgObj = new Messages();
	                    msgObj.setUser_id_fk(obj.getHod_user_id_fk());
	                    msgObj.setMessage("A new Utility Shifting against "+obj.getProject_id_fk()+" has been added");
	                    msgObj.setRedirect_url("/get-utility-shifting/"+USID);
	                    msgObj.setMessage_type("Utility Shifting");	
	                    BeanPropertySqlParameterSource paramSource1 = new BeanPropertySqlParameterSource(msgObj);
	                    template.update(messageQry, paramSource1);							
	                
	                /*********************************************************************************************/
	                String mailTo = "";
	                String mailCC = "";
	                for(int i=0;i<SplitEmail.length;i++)
	                {
	                    if (!StringUtils.isEmpty(SplitEmail[i])) {
	                        mailTo = mailTo + SplitEmail[i] + ",";
	                    }
	                }

	                if (!StringUtils.isEmpty(mailTo)) {
	                    mailTo = org.apache.commons.lang3.StringUtils.chop(mailTo);
	                }

	                if (!StringUtils.isEmpty(mailCC)) {
	                    mailCC = org.apache.commons.lang3.StringUtils.chop(mailCC);
	                }

	                String mailBodyHeader =  "A new Utility Shifting against "+obj.getProject_id_fk()+" has been added";
	                
	                UtilityShifting sobj = null;

	                // PostgreSQL: FORMAT() -> TO_CHAR() (already converted)
	                String query = "SELECT distinct s.*,TO_CHAR(identification,'DD-MM-YYYY') as identification,TO_CHAR(start_date,'DD-MM-YYYY') as start_date,"
	                        + "TO_CHAR(planned_completion_date,'DD-MM-YYYY') as planned_completion_date,TO_CHAR(shifting_completion_date,'DD-MM-YYYY') as shifting_completion_date,"
	                        + "p.project_name,c.contract_short_name,p.project_id as project_id_fk "
	                        + "from utility_shifting s "
	                        + "LEFT JOIN contract c ON s.impacted_contract_id_fk  = c.contract_id "
	                        + "LEFT JOIN utility_shifting_executives us on s.project_id_fk = us.project_id_fk  "
	                        + "LEFT JOIN project p ON us.project_id_fk  = p.project_id "
	                        + "where utility_shifting_id = ? " ;
	                Object[] pValues = new Object[] { USID };
	                        
	                sobj = (UtilityShifting)jdbcTemplate.queryForObject( query, pValues, new BeanPropertyRowMapper<UtilityShifting>(UtilityShifting.class));						

	                sobj.setMail_body_header(mailBodyHeader);

	                String emailSubject = "PMIS Utility Shifting Notification - Utility Shifting ";

	                Mail mail = new Mail();
	                mail.setMailTo(mailTo);
	                mail.setMailCc(mailCC);
	                mail.setMailBcc(CommonConstants.BCC_MAIL);
	                mail.setMailSubject(emailSubject);
	                mail.setTemplateName("UtilityShiftingAlert.vm");

	                SimpleDateFormat monthFormat = new SimpleDateFormat("dd-MMM-YYYY");
	                String today_date = monthFormat.format(new Date()).toUpperCase();

	                SimpleDateFormat yearFormat = new SimpleDateFormat("YYYY");
	                String current_year = yearFormat.format(new Date()).toUpperCase();

	                if (!StringUtils.isEmpty(mailTo)) {
	                    EMailSender emailSender = new EMailSender();
	                    logger.error("sendEmailWithUtilityShiftingAlert() >> Sending mail to " + mailTo + ": Start ");
	                    logger.error("sendEmailWithUtilityShiftingAlert() >> Sending mail CC " + mailCC + ": Start ");
	                    emailSender.sendEmailWithUtilityShiftingAlert(mail, sobj, today_date, current_year);
	                    logger.error("sendEmailWithUtilityShiftingAlert() >> Sending mail to " + mailTo + ": end ");
	                    logger.error("sendEmailWithUtilityShiftingAlert() >> Sending mail CC " + mailCC + ": end ");
	                }					
	            }
	        }
	        }
	        //transactionManager.commit(status);
	    }catch(Exception e){ 
	        //transactionManager.rollback(status);
	        throw new Exception(e);
	    }
	    return flag;
	}
	private String getUtilityExecutives(String project_id) throws Exception {
	    if (StringUtils.isEmpty(project_id)) return "";

	    try {
	        // PostgreSQL: [user] -> "user"; STRING_AGG/CAST syntax already compatible
	        String qry = "SELECT STRING_AGG(CAST(u.user_id AS varchar(100)), ',') AS user_id "
	                   + "FROM utility_shifting_executives re "
	                   + "LEFT JOIN \"user\" u ON re.executive_user_id_fk = u.user_id "
	                   + "WHERE re.project_id_fk = ?";

	        String executives = jdbcTemplate.queryForObject(qry, new Object[]{ project_id }, String.class);
	        return (executives == null) ? "" : executives;
	    } catch (EmptyResultDataAccessException ex) {
	        return "";
	    } catch (Exception e) {
	        throw new Exception("Error fetching utility executives for project: " + project_id, e);
	    }
	}

	private String getUtilityExecutivesEmail(String project_id) throws Exception {
	    if (StringUtils.isEmpty(project_id)) return "";

	    try {
	        // PostgreSQL: [user] -> "user"
	        String qry = "SELECT STRING_AGG(u.email_id, ',') AS email_id "
	                   + "FROM utility_shifting_executives re "
	                   + "LEFT JOIN \"user\" u ON re.executive_user_id_fk = u.user_id "
	                   + "WHERE re.project_id_fk = ?";

	        String emails = jdbcTemplate.queryForObject(qry, new Object[]{ project_id }, String.class);
	        return (emails == null) ? "" : emails;
	    } catch (EmptyResultDataAccessException ex) {
	        return "";
	    } catch (Exception e) {
	        throw new Exception("Error fetching utility executives emails for project: " + project_id, e);
	    }
	}


	
	// returns comma-separated user_ids or empty string
//	private String getUtilityExecutives(String project_id) throws Exception {
//	    try {
//	        String qry = "SELECT STRING_AGG(u.user_id, ',') AS user_id " +
//	                     "FROM utility_shifting_executives re " +
//	                     "LEFT JOIN [user] u ON re.executive_user_id_fk = u.user_id " +
//	                     "WHERE re.project_id_fk = ?";
//
//	        try {
//	            String result = jdbcTemplate.queryForObject(qry, new Object[] { project_id }, String.class);
//	            return result == null ? "" : result;
//	        } catch (org.springframework.dao.EmptyResultDataAccessException ex) {
//	            return "";
//	        }
//	    } catch (Exception e) {
//	        throw new Exception(e);
//	    }
//	}
//
//	private String getUtilityExecutivesEmail(String project_id) throws Exception {
//	    try {
//	        String qry = "SELECT STRING_AGG(u.email_id, ',') AS email_id " +
//	                     "FROM utility_shifting_executives re " +
//	                     "LEFT JOIN [user] u ON re.executive_user_id_fk = u.user_id " +
//	                     "WHERE re.project_id_fk = ?";
//
//	        try {
//	            String result = jdbcTemplate.queryForObject(qry, new Object[] { project_id }, String.class);
//	            return result == null ? "" : result;
//	        } catch (org.springframework.dao.EmptyResultDataAccessException ex) {
//	            return "";
//	        }
//	    } catch (Exception e) {
//	        throw new Exception(e);
//	    }
//	}

	private String getAutoGeneratedUSId(UtilityShifting obj) throws Exception {

	    if (obj == null || StringUtils.isEmpty(obj.getProject_id_fk())) {
	        throw new IllegalArgumentException("project_id_fk is required to generate utility_shifting_id");
	    }

	    String projectId = obj.getProject_id_fk();
	    String prefix = projectId + "-US-";

	    try {
	        // fetch all existing IDs for the same project prefix
	        String qry = "SELECT utility_shifting_id FROM utility_shifting WHERE utility_shifting_id LIKE ?";
	        List<String> existing = jdbcTemplate.query(
	                qry,
	                new Object[]{ prefix + "%" },
	                (rs, rowNum) -> rs.getString("utility_shifting_id")
	        );

	        int max = 0;
	        for (String id : existing) {
	            if (id == null) continue;

	            // extract numeric suffix after last '-'
	            int dashIndex = id.lastIndexOf('-');
	            if (dashIndex >= 0 && dashIndex + 1 < id.length()) {
	                String suffix = id.substring(dashIndex + 1);
	                try {
	                    int val = Integer.parseInt(suffix);
	                    max = Math.max(max, val);
	                } catch (NumberFormatException ignore) {}
	            }
	        }

	        int next = max + 1;
	        String formatted = String.format("%04d", next); // 0001, 0002, ...

	        return prefix + formatted;

	    } catch (Exception e) {
	        throw new Exception("Error generating Utility Shifting ID", e);
	    }
	}

    @Override
	public int getTotalRecords(UtilityShifting obj, String searchParameter) throws Exception {
		int totalRecords = 0;
		try {
			// PostgreSQL: COUNT(*) returns bigint - cast to INTEGER so queryForObject(...,Integer.class) below still works
			String qry = "SELECT CAST(count(DISTINCT utility_shifting_id) AS INTEGER) as total_records "
					+ "from utility_shifting s "
					+ "LEFT OUTER JOIN contract c ON s.impacted_contract_id_fk  = c.contract_id "
					+ "left join utility_shifting_executives us on s.project_id_fk = us.project_id_fk  "
					+ "LEFT OUTER JOIN project p ON us.project_id_fk  = p.project_id "
					+ "LEFT OUTER JOIN \"user\" u ON s.hod_user_id_fk = u.user_id "
					+ "where utility_shifting_id is not null " ;
			int arrSize = 0;
			
		
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				qry = qry + " and s.project_id_fk = ? ";
				arrSize++;
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getLocation_name())) {
				qry = qry + " and location_name = ? ";
				arrSize++;
			}			
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getUtility_category_fk())) {
				qry = qry + " and utility_category_fk = ? ";
				arrSize++;
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getUtility_type_fk())) {
				qry = qry + " and utility_type_fk = ? ";
				arrSize++;
			}
			
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getShifting_status_fk())) {
				qry = qry + " and shifting_status_fk=? ";
				arrSize++;
			}
			if(!StringUtils.isEmpty(obj) &&  !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
				qry = qry + " and us.executive_user_id_fk = ? ";
				arrSize++;
			}
			if(!StringUtils.isEmpty(searchParameter)) {
				qry = qry + " and (utility_shifting_id like ? or utility_description like ? or utility_type_fk like ? or utility_category_fk like ? "
						+ "or owner_name like ? or execution_agency_fk like ? or shifting_status_fk like ? or u.user_name ilike ? "
							+ "or s.custodian ilike ? or TO_CHAR(s.modified_date,'DD-MM-YYYY') like ?)";
				arrSize++;
				arrSize++;
				arrSize++;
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

			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				pValues[i++] = obj.getProject_id_fk();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getLocation_name())) {
				pValues[i++] = obj.getLocation_name();
			}			
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getUtility_category_fk())) {
				pValues[i++] = obj.getUtility_category_fk();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getUtility_type_fk())) {
				pValues[i++] = obj.getUtility_type_fk();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getShifting_status_fk())) {
				pValues[i++] = obj.getShifting_status_fk();
			}
			if(!StringUtils.isEmpty(obj) &&  !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
				pValues[i++] = obj.getUser_id();
			}
			if(!StringUtils.isEmpty(searchParameter)) {
				pValues[i++] = "%"+searchParameter+"%";
				pValues[i++] = "%"+searchParameter+"%";
				pValues[i++] = "%"+searchParameter+"%";
				pValues[i++] = "%"+searchParameter+"%";
				pValues[i++] = "%"+searchParameter+"%";
				pValues[i++] = "%"+searchParameter+"%";
				pValues[i++] = "%"+searchParameter+"%";
				pValues[i++] = "%"+searchParameter+"%";
				pValues[i++] = "%"+searchParameter+"%";
				pValues[i++] = "%"+searchParameter+"%";
			}
			
			totalRecords = jdbcTemplate.queryForObject( qry,pValues,Integer.class);
		}catch(Exception e){ 
			e.printStackTrace();
			throw new Exception(e);
		}
		return totalRecords;
	}
	@Override
	public List<UtilityShifting> getUtilityShiftingList(UtilityShifting obj, int startIndex, int offset,
			String searchParameter) throws Exception{
		List<UtilityShifting> objsList = null;
		try {
			String qry =
				    "SELECT DISTINCT s.*, " +
				    "       s.modified_by, " +
				    "       TO_CHAR(s.modified_date,'DD-MM-YYYY') AS modified_date, " +
				    "       s.hod_user_id_fk, u.user_name, u.designation, chainage, " +
				    "       COALESCE(s.modified_date, s.created_date) AS progress_date " +
				    "FROM utility_shifting s " +
				    "LEFT JOIN contract c ON s.impacted_contract_id_fk = c.contract_id " +
				    "LEFT JOIN utility_shifting_executives us ON s.project_id_fk = us.project_id_fk " +
				    "LEFT JOIN project p ON us.project_id_fk = p.project_id " +
				    "LEFT JOIN \"user\" u ON s.hod_user_id_fk = u.user_id " +
				    "WHERE s.utility_shifting_id IS NOT NULL ";

			
			int arrSize = 0;
		
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				qry = qry + " and s.project_id_fk = ? ";
				arrSize++;
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getLocation_name())) {
				qry = qry + " and location_name = ? ";
				arrSize++;
			}			
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getUtility_category_fk())) {
				qry = qry + " and utility_category_fk = ? ";
				arrSize++;
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getUtility_type_fk())) {
				qry = qry + " and utility_type_fk = ? ";
				arrSize++;
			}
			
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getShifting_status_fk())) {
				qry = qry + " and shifting_status_fk =? ";
				arrSize++;
			}
			if(!StringUtils.isEmpty(obj) &&  !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
				qry = qry + " and us.executive_user_id_fk = ? ";
				arrSize++;
			}
			if(!StringUtils.isEmpty(searchParameter)) {
				qry = qry + " and (utility_shifting_id like ? or utility_description like ? or utility_type_fk like ? or utility_category_fk like ? "
						+ "or owner_name like ? or execution_agency_fk like ? or shifting_status_fk like ? or u.user_name ilike ? "
							+ "or s.custodian ilike ? or TO_CHAR(s.modified_date,'DD-MM-YYYY') like ?)";
				arrSize++;
				arrSize++;
				arrSize++;
				arrSize++;
				arrSize++;
				arrSize++;
				arrSize++;
				arrSize++;
				arrSize++;
				arrSize++;
			}	
			if(!StringUtils.isEmpty(startIndex) && !StringUtils.isEmpty(offset)) {
				// PostgreSQL supports the same ANSI OFFSET ... FETCH NEXT ... ROWS ONLY syntax, no change needed here
				qry = qry + "ORDER BY COALESCE(s.modified_date, s.created_date) DESC\r\n"
						+ "OFFSET ? ROWS FETCH NEXT ? ROWS ONLY";
				arrSize++;
				arrSize++;
			}			
			
			Object[] pValues = new Object[arrSize];
			
			int i = 0;
 
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				pValues[i++] = obj.getProject_id_fk();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getLocation_name())) {
				pValues[i++] = obj.getLocation_name();
			}			
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getUtility_category_fk())) {
				pValues[i++] = obj.getUtility_category_fk();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getUtility_type_fk())) {
				pValues[i++] = obj.getUtility_type_fk();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getShifting_status_fk())) {
				pValues[i++] = obj.getShifting_status_fk();
			}
			if(!StringUtils.isEmpty(obj) &&  !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
				pValues[i++] = obj.getUser_id();
			}
			if(!StringUtils.isEmpty(searchParameter)) {
				pValues[i++] = "%"+searchParameter+"%";
				pValues[i++] = "%"+searchParameter+"%";
				pValues[i++] = "%"+searchParameter+"%";
				pValues[i++] = "%"+searchParameter+"%";
				pValues[i++] = "%"+searchParameter+"%";
				pValues[i++] = "%"+searchParameter+"%";
				pValues[i++] = "%"+searchParameter+"%";
				pValues[i++] = "%"+searchParameter+"%";
				pValues[i++] = "%"+searchParameter+"%";
				pValues[i++] = "%"+searchParameter+"%";
			}
			if(!StringUtils.isEmpty(startIndex) && !StringUtils.isEmpty(offset)) {
				pValues[i++] = startIndex;
				pValues[i++] = offset;
			}
			objsList = jdbcTemplate.query( qry, pValues, new BeanPropertyRowMapper<UtilityShifting>(UtilityShifting.class));	
		}catch(Exception e){
			e.printStackTrace();
			throw new Exception(e);
		}
		return objsList;
	}
 
	@Override
	public UtilityShifting getUtilityShifting(UtilityShifting obj) throws Exception{
		UtilityShifting sobj = null;
		try {
			// PostgreSQL: FORMAT() -> TO_CHAR(), [USER] -> "user"
			String qry = "SELECT DISTINCT " +
				    "s.*, " +
				    "(SELECT executive_user_id_fk " +
				    " FROM utility_shifting_executives re " +
				    " WHERE s.project_id_fk = re.project_id_fk " +
				    " AND executive_user_id_fk = ?) as executive_user_id_fk, " +
				    "TO_CHAR(identification, 'DD-MM-YYYY') as identification, " +
				    "TO_CHAR(start_date, 'DD-MM-YYYY') as start_date, " +
				    "TO_CHAR(planned_completion_date, 'DD-MM-YYYY') as planned_completion_date, " +
				    "TO_CHAR(shifting_completion_date, 'DD-MM-YYYY') as shifting_completion_date, " +
				    "p.project_name, " +
				    "c.contract_short_name, " +
				    "p.project_id as project_id_fk, " +
				    "s.hod_user_id_fk, " +
				    "custodian, " +
				    "executed_by, " +
				    "impacted_element, " +
				    "affected_structures, " +
				    "chainage, " +
				    "u.user_name as user_name " +
				    "FROM utility_shifting s " +
				    "LEFT OUTER JOIN contract c ON s.impacted_contract_id_fk = c.contract_id " +
				    "LEFT OUTER JOIN project p ON s.project_id_fk = p.project_id " +
				    "LEFT OUTER JOIN \"user\" u ON u.user_id = s.hod_user_id_fk " +
				    "LEFT OUTER JOIN utility_shifting_executives us ON c.project_id_fk = us.project_id_fk " +
				    "WHERE utility_shifting_id = ?";
			
			int arrSize = 2;
			
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				qry = qry + " and project_id_fk = ? ";
				arrSize++;
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getLocation_name())) {
				qry = qry + " and location_name = ? ";
				arrSize++;
			}			
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getUtility_category_fk())) {
				qry = qry + " and utility_category_fk = ? ";
				arrSize++;
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getUtility_type_fk())) {
				qry = qry + " and utility_type_fk = ? ";
				arrSize++;
			}
			
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getShifting_status_fk())) {
				qry = qry + " and shifting_status_fk ? ";
				arrSize++;
			}
			Object[] pValues = new Object[arrSize];
			
			int i = 0;
			pValues[i++] = obj.getUser_id();
			pValues[i++] = obj.getUtility_shifting_id();
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				pValues[i++] = obj.getProject_id_fk();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getLocation_name())) {
				pValues[i++] = obj.getLocation_name();
			}			
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getUtility_category_fk())) {
				pValues[i++] = obj.getUtility_category_fk();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getUtility_type_fk())) {
				pValues[i++] = obj.getUtility_type_fk();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getShifting_status_fk())) {
				pValues[i++] = obj.getShifting_status_fk();
			}
			sobj = (UtilityShifting)jdbcTemplate.queryForObject( qry, pValues, new BeanPropertyRowMapper<UtilityShifting>(UtilityShifting.class));	
			
			if(!StringUtils.isEmpty(sobj)) {				
				String filesQry ="select id, utility_shifting_id,name, attachment,utility_shifting_file_type_fk as utility_shifting_file_type from utility_shifting_files where utility_shifting_id = ? ";					
				List<UtilityShifting> objsList = jdbcTemplate.query( filesQry,new Object[] {sobj.getId()}, new BeanPropertyRowMapper<UtilityShifting>(UtilityShifting.class));					
				if(!StringUtils.isEmpty(objsList)) {
					sobj.setUtilityShiftingFilesList(objsList);
				}
				// PostgreSQL: FORMAT() -> TO_CHAR()
				String filesCMQry ="select id, TO_CHAR(progress_date,'DD-MM-YYYY') as progress_date, progress_of_work from utility_shifting_progress where utility_shifting_id = ? ";					
				List<UtilityShifting> objsCMList = jdbcTemplate.query( filesCMQry,new Object[] {obj.getUtility_shifting_id()}, new BeanPropertyRowMapper<UtilityShifting>(UtilityShifting.class));					
				if(!StringUtils.isEmpty(objsCMList)) {
					sobj.setUtilityShiftingProgressDetailsList(objsCMList);
				}				
			}	
		}catch(Exception e){ 
			e.printStackTrace();
			throw new Exception(e);
		}
		return sobj;
	}
	@Override
	public boolean updateUtilityShifting(UtilityShifting obj) throws Exception {
	    boolean flag = false;

	    int checkCnt = checkUtilityAnyColumnUpdate(obj);
	    try {
	        NamedParameterJdbcTemplate template = new NamedParameterJdbcTemplate(jdbcTemplate.getDataSource());
	        String qry = "UPDATE utility_shifting SET project_id_fk=:project_id_fk, " +
	                "identification=NULLIF(:identification,'')::date, location_name=:location_name, reference_number=:reference_number, " +
	                "utility_description=:utility_description, utility_type_fk=:utility_type_fk, utility_category_fk=:utility_category_fk, owner_name=:owner_name, execution_agency_fk=:execution_agency_fk, " +
	                "contract_id_fk=:contract_id_fk, start_date=NULLIF(:start_date,'')::date, scope=NULLIF(:scope,'')::double precision, completed=NULLIF(:completed,'')::double precision, " +
	                "shifting_status_fk=:shifting_status_fk, shifting_completion_date=NULLIF(:shifting_completion_date,'')::date, remarks=:remarks, " +
	                "latitude=NULLIF(:latitude,'')::double precision, longitude=NULLIF(:longitude,'')::double precision, " +
	                "impacted_contract_id_fk=:impacted_contract_id_fk, requirement_stage_fk=:requirement_stage_fk, planned_completion_date=NULLIF(:planned_completion_date,'')::date, unit_fk=:unit_fk, " +
	                "modified_by=:modified_by, modified_date=CURRENT_TIMESTAMP, hod_user_id_fk=:hod_user_id_fk, custodian=:custodian, executed_by=:executed_by, " +
	                "impacted_element=:impacted_element, affected_structures=:affected_structures, chainage=NULLIF(:chainage,'') " +
	                "WHERE id=:id::integer";

	        BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(obj);
	        int count = template.update(qry, paramSource);
	        if (count > 0) {
	            flag = true;
	        }

	        if (flag) {

	            // ----------------- PROGRESS DETAILS -----------------
	            String deleteProgressDataQry = "delete from utility_shifting_progress where utility_shifting_id = :utility_shifting_id";

	            UtilityShifting fileObj = new UtilityShifting();
	            fileObj.setUtility_shifting_id(obj.getId());
	            paramSource = new BeanPropertySqlParameterSource(obj);
	            template.update(deleteProgressDataQry, paramSource);

	            if (!StringUtils.isEmpty(obj.getProgress_dates()) && obj.getProgress_dates().length > 0) {
	                obj.setProgress_dates(CommonMethods.replaceEmptyByNullInSringArray(obj.getProgress_dates()));
	            }
	            if (!StringUtils.isEmpty(obj.getProgress_of_works()) && obj.getProgress_of_works().length > 0) {
	                obj.setProgress_of_works(CommonMethods.replaceEmptyByNullInSringArray(obj.getProgress_of_works()));
	            }

	            String[] progressDates = obj.getProgress_dates();
	            String[] progressOfWorks = obj.getProgress_of_works();

	            String insertQry = "INSERT INTO utility_shifting_progress"
	                    + "(progress_date, progress_of_work, utility_shifting_id)"
	                    + "VALUES"
	                    + "(?::date,?,?)";

	            int[] counts = jdbcTemplate.batchUpdate(insertQry,
	                    new BatchPreparedStatementSetter() {
	                        @Override
	                        public void setValues(PreparedStatement ps, int i) throws SQLException {
	                            int k = 1;
	                            ps.setString(k++, progressDates.length > 0 ? DateParser.parse(progressDates[i]) : null);
	                            ps.setString(k++, progressOfWorks.length > 0 ? progressOfWorks[i] : null);
	                            ps.setString(k++, obj.getUtility_shifting_id());
	                        }

	                        @Override
	                        public int getBatchSize() {
	                            int arraySize = 0;
	                            if (!StringUtils.isEmpty(obj.getProgress_dates()) && obj.getProgress_dates().length > 0) {
	                                obj.setProgress_dates(CommonMethods.replaceEmptyByNullInSringArray(obj.getProgress_dates()));
	                                if (arraySize < obj.getProgress_dates().length) {
	                                    arraySize = obj.getProgress_dates().length;
	                                }
	                            }
	                            if (!StringUtils.isEmpty(obj.getProgress_of_works()) && obj.getProgress_of_works().length > 0) {
	                                obj.setProgress_of_works(CommonMethods.replaceEmptyByNullInSringArray(obj.getProgress_of_works()));
	                                if (arraySize < obj.getProgress_of_works().length) {
	                                    arraySize = obj.getProgress_of_works().length;
	                                }
	                            }
	                            return arraySize;
	                        }
	                    });

	            // ----------------- FILES: DELETE OLD -----------------
	            String deleteFilesQry = "delete from utility_shifting_files where utility_shifting_id = :id";

	            UtilityShifting fileObj1 = new UtilityShifting();
	            fileObj1.setUtility_shifting_id(obj.getId());
	            paramSource = new BeanPropertySqlParameterSource(obj);
	            template.update(deleteFilesQry, paramSource);

	            // ----------------- FILES: INSERT NEW (FIXED) -----------------
	            int arraySize = 0;

	            // Normalize and get max size from attachment_file_types
	            if (!StringUtils.isEmpty(obj.getAttachment_file_types())
	                    && obj.getAttachment_file_types().length > 0) {
	                obj.setAttachment_file_types(
	                        CommonMethods.replaceEmptyByNullInSringArray(obj.getAttachment_file_types()));
	                if (arraySize < obj.getAttachment_file_types().length) {
	                    arraySize = obj.getAttachment_file_types().length;
	                }
	            }

	            // Normalize and get max size from attachmentNames
	            if (!StringUtils.isEmpty(obj.getAttachmentNames())
	                    && obj.getAttachmentNames().length > 0) {
	                obj.setAttachmentNames(
	                        CommonMethods.replaceEmptyByNullInSringArray(obj.getAttachmentNames()));
	                if (arraySize < obj.getAttachmentNames().length) {
	                    arraySize = obj.getAttachmentNames().length;
	                }
	            }

	            // Get max size from files list
	            if (!StringUtils.isEmpty(obj.getUtilityShiftingFiles())
	                    && obj.getUtilityShiftingFiles().size() > 0) {
	                if (arraySize < obj.getUtilityShiftingFiles().size()) {
	                    arraySize = obj.getUtilityShiftingFiles().size();
	                }
	            }

	            // Also consider attachmentFileNames length
	            if (!StringUtils.isEmpty(obj.getAttachmentFileNames())
	                    && obj.getAttachmentFileNames().length > 0) {
	                if (arraySize < obj.getAttachmentFileNames().length) {
	                    arraySize = obj.getAttachmentFileNames().length;
	                }
	            }

	            String fileQry = "INSERT INTO utility_shifting_files "
	                    + "(name,attachment,utility_shifting_id,utility_shifting_file_type_fk) "
	                    + "VALUES(:name,:attachment,:utility_shifting_id,:utility_shifting_file_type)";

	            List<MultipartFile> usFiles = obj.getUtilityShiftingFiles();
	            String[] attachmentfiletypes = obj.getAttachment_file_types();
	            String[] attachmentNames = obj.getAttachmentNames();
	            String[] attachmentFileNames = obj.getAttachmentFileNames();

	            for (int i = 0; i < arraySize; i++) {

	                MultipartFile multipartFile = (usFiles != null && usFiles.size() > i)
	                        ? usFiles.get(i)
	                        : null;

	                String type = (attachmentfiletypes != null && attachmentfiletypes.length > i)
	                        ? attachmentfiletypes[i]
	                        : null;

	                String name = (attachmentNames != null && attachmentNames.length > i)
	                        ? attachmentNames[i]
	                        : null;

	                String fileName_new = (attachmentFileNames != null && attachmentFileNames.length > i)
	                        ? attachmentFileNames[i]
	                        : null;

	                // Skip row if nothing meaningful is present
	                boolean hasFile = multipartFile != null && !multipartFile.isEmpty() && multipartFile.getSize() > 0;
	                boolean hasName = name != null && !name.trim().isEmpty();

	                if (!hasFile && !hasName) {
	                    continue;
	                }

	                String saveDirectory = CommonConstants2.UTILITY_SHIFTING_FILE_SAVING_PATH;

	                if (hasFile) {
	                    // if name doesn't contain extension, fallback to original file name
	                    String baseName = (name != null && name.contains("."))
	                            ? name
	                            : multipartFile.getOriginalFilename();

	                    DateFormat df = new SimpleDateFormat("ddMMYY-HHmm");
	                    // safe split
	                    String ext = "";
	                    if (baseName != null && baseName.contains(".")) {
	                        String[] parts = baseName.split("\\.");
	                        ext = parts[parts.length - 1];
	                    }
	                    fileName_new = "UtilityShifting-" + obj.getUtility_shifting_id()
	                            + "-" + df.format(new Date())
	                            + (ext.isEmpty() ? "" : "." + ext);

	                    FileUploads.singleFileSaving(multipartFile, saveDirectory, fileName_new);
	                }

	                UtilityShifting fileObj11 = new UtilityShifting();
	                fileObj11.setName(name);
	                fileObj11.setAttachment(fileName_new);
	                fileObj11.setUtility_shifting_id(obj.getId());
	                fileObj11.setUtility_shifting_file_type(type);

	                BeanPropertySqlParameterSource paramSourceFiles =
	                        new BeanPropertySqlParameterSource(fileObj11);
	                template.update(fileQry, paramSourceFiles);
	            }

	            // ----------------- FORM HISTORY -----------------
	            FormHistory formHistory = new FormHistory();
	            formHistory.setCreated_by_user_id_fk(obj.getCreated_by_user_id_fk());
	            formHistory.setUser(obj.getDesignation() + " - " + obj.getUser_name());
	            formHistory.setModule_name_fk("Utility Shifting");
	            formHistory.setForm_name("Update Utility Shifting");
	            formHistory.setForm_action_type("Update");
	            formHistory.setForm_details("Utility Shifting " + obj.getUtility_shifting_id() + " Updated");
	            formHistory.setProject_id_fk(obj.getProject_id_fk());
	            formHistory.setContract_id_fk(obj.getContract_id_fk());

	            boolean history_flag = formsHistoryDao.saveFormHistory(formHistory);

	            // ----------------- MESSAGES IF ANY COLUMN CHANGED -----------------
	            if (checkCnt > 0) {

	                String messageQry = "INSERT INTO messages (message,user_id_fk,redirect_url,created_date,message_type)"
	                        + "VALUES" + "(:message,:user_id_fk,:redirect_url,CURRENT_TIMESTAMP,:message_type)";
	                String executives = getUtilityExecutives(obj.getProject_id_fk());
	                String[] SplitStr = executives.split(",");

	                for (int i = 0; i < SplitStr.length; i++) {
	                    Messages msgObj = new Messages();
	                    msgObj.setUser_id_fk(SplitStr[i]);
	                    msgObj.setMessage("A new Utility Shifting against " + obj.getProject_id_fk() + " has been updated");
	                    msgObj.setRedirect_url("/get-utility-shifting/" + obj.getUtility_shifting_id());
	                    msgObj.setMessage_type("Utility Shifting");
	                    BeanPropertySqlParameterSource paramSource1 = new BeanPropertySqlParameterSource(msgObj);
	                    template.update(messageQry, paramSource1);
	                }

	                Messages msgObj = new Messages();
	                msgObj.setUser_id_fk(obj.getHod_user_id_fk());
	                msgObj.setMessage("A new Utility Shifting against " + obj.getProject_id_fk() + " has been updated");
	                msgObj.setRedirect_url("/get-utility-shifting/" + obj.getUtility_shifting_id());
	                msgObj.setMessage_type("Utility Shifting");
	                BeanPropertySqlParameterSource paramSource1 = new BeanPropertySqlParameterSource(msgObj);
	                template.update(messageQry, paramSource1);
	            }
	        }
	        //transactionManager.commit(status);
	    } catch (Exception e) {
	        e.printStackTrace();
	        //transactionManager.rollback(status);
	        throw new Exception(e);
	    }
	    return flag;
	}

	private int checkUtilityAnyColumnUpdate(UtilityShifting obj) throws Exception {
		int checkCnt=0;
		List<UtilityShifting> objsList = null;
		try {
			String qry = "SELECT * from utility_shifting where utility_shifting_id='"+obj.getUtility_shifting_id()+"'";
			objsList = jdbcTemplate.query( qry, new BeanPropertyRowMapper<UtilityShifting>(UtilityShifting.class));	

			if(!StringUtils.isEmpty(objsList) && objsList.size() > 0)
			{
				UtilityShifting existingObj = objsList.get(0);
				if(!StringUtils.isEmpty(existingObj)) {
					
					if(!StringUtils.isEmpty(existingObj.getProject_id_fk()) && 
							!StringUtils.isEmpty(obj.getProject_id_fk()) && existingObj.getProject_id_fk().compareTo(obj.getProject_id_fk())!=0)
					{
						checkCnt=1;
					}
					if(!StringUtils.isEmpty(existingObj.getLocation_name()) && 
							!StringUtils.isEmpty(obj.getLocation_name()) && existingObj.getLocation_name().compareTo(obj.getLocation_name())!=0)
					{
						checkCnt=1;
					}
					if(!StringUtils.isEmpty(existingObj.getReference_number()) && 
							!StringUtils.isEmpty(obj.getReference_number()) && existingObj.getReference_number().compareTo(obj.getReference_number())!=0)
					{
						checkCnt=1;
					}
					if(!StringUtils.isEmpty(existingObj.getUtility_description()) && 
							!StringUtils.isEmpty(obj.getUtility_description()) && existingObj.getUtility_description().compareTo(obj.getUtility_description())!=0)
					{
						checkCnt=1;
					}
					if(!StringUtils.isEmpty(existingObj.getOwner_name()) && 
							!StringUtils.isEmpty(obj.getOwner_name()) && existingObj.getOwner_name().compareTo(obj.getOwner_name())!=0)
					{
						checkCnt=1;
					}
					if(!StringUtils.isEmpty(existingObj.getUtility_type_fk()) && 
							!StringUtils.isEmpty(obj.getUtility_type_fk()) && existingObj.getUtility_type_fk().compareTo(obj.getUtility_type_fk())!=0)
					{
						checkCnt=1;
					}
					if(!StringUtils.isEmpty(existingObj.getUtility_category_fk()) && 
							!StringUtils.isEmpty(obj.getUtility_category_fk()) && existingObj.getUtility_category_fk().compareTo(obj.getUtility_category_fk())!=0)
					{
						checkCnt=1;
					}
					if(!StringUtils.isEmpty(existingObj.getExecution_agency_fk()) && 
							!StringUtils.isEmpty(obj.getExecution_agency_fk()) && existingObj.getExecution_agency_fk().compareTo(obj.getExecution_agency_fk())!=0)
					{
						checkCnt=1;
					}
					if(!StringUtils.isEmpty(existingObj.getPlanned_completion_date()) && 
							!StringUtils.isEmpty(obj.getPlanned_completion_date()) && existingObj.getPlanned_completion_date().compareTo(obj.getPlanned_completion_date())!=0)
					{
						checkCnt=1;
					}
				}
			}
			
		} catch (Exception e) {
			e.printStackTrace();
			throw new Exception(e);
		}		
		return checkCnt;
	}
	@Override
	public List<UtilityShifting> getUtilityShiftingUploadsList(UtilityShifting obj) throws Exception {
		List<UtilityShifting> objsList = null;
		try {
			// PostgreSQL: FORMAT() -> TO_CHAR(); [user] -> "user"
			String qry = "SELECT utility_data_id, uploaded_file, us.status, us.remarks, uploaded_by_user_id_fk, TO_CHAR(uploaded_on,'DD-Mon-YYYY HH12:MI AM') as uploaded_on "
					+ ",uploaded_on as date from utility_shifting_upload_data us " 
					+ "LEFT JOIN \"user\" u ON us.uploaded_by_user_id_fk = u.user_id "
					+ "where utility_data_id is not null order by utility_data_id desc ";
			
		    objsList = jdbcTemplate.query( qry, new BeanPropertyRowMapper<UtilityShifting>(UtilityShifting.class));

		}catch(Exception e){ 
			throw new Exception(e);
		}
		return objsList;
	}
	@Override
	public List<UtilityShifting> getUtilityShiftingList(UtilityShifting obj) throws Exception {
		List<UtilityShifting> objsList = null;
		try {
			// PostgreSQL: FORMAT() -> TO_CHAR(); [user] -> "user"
			String qry = "SELECT distinct s.*,s.id, s.utility_shifting_id, s.project_id_fk,us.project_id_fk,p.project_name,c.contract_short_name,TO_CHAR(s.identification ,'DD-MM-YYYY') AS  identification, s.location_name, reference_number, utility_description, utility_type_fk, "
					+ "utility_category_fk, s.owner_name, execution_agency_fk, contract_id_fk,  TO_CHAR(s.start_date ,'DD-MM-YYYY') AS start_date, s.scope, s.completed, s.shifting_status_fk, TO_CHAR(shifting_completion_date ,'DD-MM-YYYY') AS shifting_completion_date, "
					+ "s.remarks, s.latitude, s.longitude, impacted_contract_id_fk, requirement_stage_fk, TO_CHAR(s.planned_completion_date ,'DD-MM-YYYY') AS planned_completion_date, unit_fk, s.created_by, s.created_date, s.modified_by,"
					+ " s.modified_date,custodian,executed_by,impacted_element,affected_structures,c.contract_id,c.contract_name,c.contract_short_name,us.project_id_fk,p.project_name,"
					+ "s.hod_user_id_fk,u.user_name,u.designation,chainage "
					+ " from utility_shifting s "					
					+ "LEFT OUTER JOIN contract c ON s.impacted_contract_id_fk  = c.contract_id "
					+ "LEFT OUTER JOIN project p ON s.project_id_fk = p.project_id "
					+ "LEFT OUTER JOIN utility_shifting_executives us on s.project_id_fk = us.project_id_fk "
					+ "LEFT OUTER JOIN \"user\" u on s.hod_user_id_fk = u.user_id "
					+ "where utility_shifting_id is not null " ;
			int arrSize = 0;
		
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				qry = qry + " and s.project_id_fk = ? ";
				arrSize++;
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getLocation_name())) {
				qry = qry + " and location_name = ? ";
				arrSize++;
			}			
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getUtility_category_fk())) {
				qry = qry + " and utility_category_fk = ? ";
				arrSize++;
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getUtility_type_fk())) {
				qry = qry + " and utility_type_fk = ? ";
				arrSize++;
			}
			
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getShifting_status_fk())) {
				qry = qry + " and shifting_status_fk =? ";
				arrSize++;
			}
			if(!StringUtils.isEmpty(obj) &&  !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
				qry = qry + " and us.executive_user_id_fk = ? ";
				arrSize++;
			}	
			
			Object[] pValues = new Object[arrSize];
			
			int i = 0;

			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				pValues[i++] = obj.getProject_id_fk();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getLocation_name())) {
				pValues[i++] = obj.getLocation_name();
			}			
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getUtility_category_fk())) {
				pValues[i++] = obj.getUtility_category_fk();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getUtility_type_fk())) {
				pValues[i++] = obj.getUtility_type_fk();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getShifting_status_fk())) {
				pValues[i++] = obj.getShifting_status_fk();
			}
			if(!StringUtils.isEmpty(obj) &&  !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())) {
				pValues[i++] = obj.getUser_id();
			}			
			objsList = jdbcTemplate.query( qry, pValues, new BeanPropertyRowMapper<UtilityShifting>(UtilityShifting.class));	
		}catch(Exception e){ 
			e.printStackTrace();
			throw new Exception(e);
		}
		return objsList;
	}
	@Override
	public List<UtilityShifting> getRDetailsList(String utility_shifting_id) throws Exception {
		List<UtilityShifting> objsList = null;
		try {
			// PostgreSQL: FORMAT() -> TO_CHAR()
			String qry ="select rc.id, TO_CHAR(progress_date ,'DD-MM-YYYY') AS progress_date, progress_of_work, r.utility_shifting_id as utility_shifting_id  "
					+ "from utility_shifting_progress rc "
					+ "LEFT JOIN utility_shifting r on rc.utility_shifting_id = r.utility_shifting_id "
					+ "WHERE rc.utility_shifting_id is not null ";
			int arrSize = 0;
			if(!StringUtils.isEmpty(utility_shifting_id) ) {
				qry = qry + " and rc.utility_shifting_id  = ? ";
				arrSize++;
			}
			Object[] pValues = new Object[arrSize];
			int i = 0;
			if(!StringUtils.isEmpty(utility_shifting_id)) {
				pValues[i++] = utility_shifting_id;
			}
		    objsList = jdbcTemplate.query( qry,pValues, new BeanPropertyRowMapper<UtilityShifting>(UtilityShifting.class));
		}catch(Exception e){ 
			e.printStackTrace();
			throw new Exception(e);
		}
		return objsList;
	}
	@Override
	public boolean saveUSDataUploadFile(UtilityShifting obj) throws Exception {

	    boolean flag = false;

	    try {
	        NamedParameterJdbcTemplate template =
	                new NamedParameterJdbcTemplate(jdbcTemplate.getDataSource());

	        String insertQry =
	                "INSERT INTO utility_shifting_upload_data " +
	                "(uploaded_file, status, remarks, uploaded_by_user_id_fk, uploaded_on) " +
	                "VALUES (:uploaded_file, :status, :remarks, :uploaded_by_user_id_fk, CURRENT_TIMESTAMP)";

	        BeanPropertySqlParameterSource paramSource =
	                new BeanPropertySqlParameterSource(obj);

	        KeyHolder keyHolder = new GeneratedKeyHolder();

	        int count = template.update(
	                insertQry,
	                paramSource,
	                keyHolder,
	                new String[] { "utility_data_id" }
	        );

	        if (count > 0) {

	        	Integer utilityDataId = keyHolder.getKey().intValue();

	        	obj.setUtility_data_id(String.valueOf(utilityDataId));

	            flag = true;

	            MultipartFile file = obj.getUtilityFile();

	            if (file != null && !file.isEmpty()) {

	                String saveDirectory = CommonConstants.UTILITY_UPLOADED_FILE_SAVING_PATH;

	                // Create directory if it doesn't exist
	                File dir = new File(saveDirectory);
	                if (!dir.exists()) {
	                    dir.mkdirs();
	                }

	                String fileName = utilityDataId + "_" + file.getOriginalFilename();

	                FileUploads.singleFileSaving(file, saveDirectory, fileName);

	                obj.setUploaded_file(fileName);

	                String updateQry =
	                        "UPDATE utility_shifting_upload_data " +
	                        "SET uploaded_file = :uploaded_file " +
	                        "WHERE utility_data_id = :utility_data_id::integer";

	                BeanPropertySqlParameterSource updateParam =
	                        new BeanPropertySqlParameterSource(obj);

	                template.update(updateQry, updateParam);
	            }
	        }

	    } catch (Exception e) {
	        e.printStackTrace();
	        throw e;
	    }

	    return flag;
	}


	private static final Pattern CHAINAGE_PATTERN =
	        Pattern.compile("^\\d+(\\.\\d+)?(\\s*-\\s*\\d+(\\.\\d+)?)?$");

	private void validateChainageFormat(String chainage) {
	    if (StringUtils.hasText(chainage) && !CHAINAGE_PATTERN.matcher(chainage.trim()).matches()) {
	        throw new IllegalArgumentException(
	                "Invalid Chainage value: '" + chainage + "'. Only numeric values are allowed (e.g. 130220.12 or 130220.12 - 130250.12).");
	    }
	}
	private Double parseNumericOrNull(String value, String fieldName) {
	    if (!StringUtils.hasText(value) || "null".equalsIgnoreCase(value.trim())) {
	        return null;
	    }
	    try {
	        return Double.valueOf(value.trim());
	    } catch (NumberFormatException e) {
	        throw new IllegalArgumentException(
	                "Invalid " + fieldName + " value: '" + value + "'. Only numeric values are allowed.");
	    }
	}

	@Transactional
	@Override
	public String[] uploadUtilityShiftingData(List<UtilityShifting> ussList, UtilityShifting us) throws Exception {
	    boolean flag = false;
	    int count = 0, row = 1, sheet = 1, subRow = 1;
	    int sheet1 = 1;
	    String errMsg = null;

	    try {
	        NamedParameterJdbcTemplate namedParamJdbcTemplate = new NamedParameterJdbcTemplate(
	                jdbcTemplate.getDataSource());

	        String insertQry =
	                "INSERT INTO utility_shifting " +
	                "(utility_shifting_id, project_id_fk, execution_agency_fk, hod_user_id_fk, utility_type_fk,  utility_category_fk,utility_description, " +
	                "location_name, custodian, identification, reference_number, chainage, executed_by, impacted_contract_id_fk, requirement_stage_fk, " +
	                "impacted_element, affected_structures, planned_completion_date, scope, completed, unit_fk, start_date, shifting_status_fk, " +
	                "shifting_completion_date, remarks, created_by, created_date, latitude, longitude) " +
	                "VALUES (" +
	                ":utility_shifting_id, :project_id_fk, :execution_agency_fk, :hod_user_id_fk, :utility_type_fk, :utility_category_fk,:utility_description, " +
	                ":location_name, :custodian, CAST(NULLIF(:identification,'') AS DATE), :reference_number, :chainage, :executed_by, :impacted_contract_id_fk, :requirement_stage_fk, " +
	                ":impacted_element, :affected_structures, " +
	                "CAST(NULLIF(:planned_completion_date,'') AS DATE), " +
	                ":scope, :completed, :unit_fk, " +
	                "CAST(NULLIF(:start_date,'') AS DATE), " +
	                ":shifting_status_fk, " +
	                "CAST(NULLIF(:shifting_completion_date,'') AS DATE), " +
	                ":remarks, :created_by_user_id_fk, CURRENT_TIMESTAMP, :latitude, :longitude)";

	        String updatetQry = "UPDATE utility_shifting SET project_id_fk = :project_id_fk, execution_agency_fk = :execution_agency_fk, "
	                + "hod_user_id_fk = :hod_user_id_fk, utility_type_fk = :utility_type_fk, utility_category_fk = :utility_category_fk, utility_description = :utility_description, location_name = :location_name, "
	                + "custodian = :custodian, identification = CAST(NULLIF(:identification,'') AS DATE), reference_number = :reference_number, chainage = :chainage, executed_by = :executed_by, "
	                + "impacted_contract_id_fk = :impacted_contract_id_fk, requirement_stage_fk = :requirement_stage_fk, impacted_element = :impacted_element, "
	                + "affected_structures = :affected_structures, planned_completion_date = CAST(NULLIF(:planned_completion_date,'') AS DATE), scope = :scope, completed = :completed, "
	                + "unit_fk = :unit_fk, start_date = CAST(NULLIF(:start_date,'') AS DATE), shifting_status_fk = :shifting_status_fk, shifting_completion_date = CAST(NULLIF(:shifting_completion_date,'') AS DATE), "
	                + "remarks = :remarks, modified_by = :created_by_user_id_fk, modified_date = CURRENT_TIMESTAMP, latitude = :latitude, longitude = :longitude "
	                + "WHERE utility_shifting_id = :utility_shifting_id";

	        for (UtilityShifting obj : ussList) {

	            String project_id = getProjectIdFromName(obj);
	            String contract_id = getContractId(obj);
	            String hod_user_id = getHodUserId(obj);

	            obj.setProject_id_fk(project_id);
	            obj.setImpacted_contract_id_fk(contract_id);
	            obj.setHod_user_id_fk(hod_user_id);

	            if (!StringUtils.isEmpty(obj.getChainage())) {

	               validateChainageFormat(obj.getChainage());

	                String c1 = obj.getChainage();
	                obj.setProject_id_fk(obj.getProject_id_fk());

	                List<UtilityShifting> getChainageCoordinates = getRRCoordinates(obj);

	                if (getChainageCoordinates != null && !getChainageCoordinates.isEmpty()
	                        && !StringUtils.isEmpty(getChainageCoordinates.get(0).getChainage())) {

	                    String splitChainage = getChainageCoordinates.get(0).getChainage();
	                    String[] splitChainage2 = splitChainage.split(",");

	                    String splitLatitude = getChainageCoordinates.get(0).getLatitude();
	                    String[] splitLatitude2 = splitLatitude.split(",");

	                    String splitLongitude = getChainageCoordinates.get(0).getLongitude();
	                    String[] splitLongitude2 = splitLongitude.split(",");

	                    if (splitChainage2.length < 2 || splitLatitude2.length < 2 || splitLongitude2.length < 2) {
	                        // only 1 chainage point returned → use directly
	                        obj.setLatitude(splitLatitude2[0]);
	                        obj.setLongitude(splitLongitude2[0]);
	                    } else {
	                        // 2 points returned → interpolate coordinates
	                        String a1 = splitChainage2[0];
	                        String x1 = splitLatitude2[0];
	                        String y1 = splitLongitude2[0];
	                        String b1 = splitChainage2[1];
	                        String x2 = splitLatitude2[1];
	                        String y2 = splitLongitude2[1];

	                        double x3 = 0;
	                        double y3 = 0;

	                        try {
	                            double c = Double.parseDouble(c1);

	                            x3 = Double.parseDouble(x2)
	                                    + (((c - Double.parseDouble(b1))
	                                            / (Double.parseDouble(b1) - Double.parseDouble(a1)))
	                                            * (Double.parseDouble(x2) - Double.parseDouble(x1)));

	                            y3 = Double.parseDouble(y2)
	                                    + (((c - Double.parseDouble(b1))
	                                            / (Double.parseDouble(b1) - Double.parseDouble(a1)))
	                                            * (Double.parseDouble(y2) - Double.parseDouble(y1)));

	                            obj.setLatitude(String.valueOf(x3));
	                            obj.setLongitude(String.valueOf(y3));

	                        } catch (NumberFormatException e) {
	                            // Chainage is not numeric. Skip latitude/longitude calculation.
	                        }
	                    }

	                } else if (getChainageCoordinates != null && !getChainageCoordinates.isEmpty()) {
	                    // chainage lookup empty → use lat/lng directly (fixed: no String.valueOf on nullable String)
	                    obj.setLatitude(getChainageCoordinates.get(0).getLatitude());
	                    obj.setLongitude(getChainageCoordinates.get(0).getLongitude());
	                }
	            }

	            String table_name = "utility_shifting";
	            String utility_shifting_id = checkLAIdMethod(obj, table_name);
	            row++;
	            sheet = 1;

	            MapSqlParameterSource paramSource = new MapSqlParameterSource();
	            paramSource.addValue("project_id_fk", obj.getProject_id_fk());
	            paramSource.addValue("execution_agency_fk", obj.getExecution_agency_fk());
	            paramSource.addValue("hod_user_id_fk", obj.getHod_user_id_fk());
	            paramSource.addValue("utility_type_fk", obj.getUtility_type_fk());
	            paramSource.addValue("utility_category_fk",
	                    StringUtils.hasText(obj.getUtility_category_fk()) ? obj.getUtility_category_fk() : null);
	            paramSource.addValue("utility_description", obj.getUtility_description());
	            paramSource.addValue("location_name", obj.getLocation_name());
	            paramSource.addValue("custodian", obj.getCustodian());
	            paramSource.addValue("identification", obj.getIdentification());
	            paramSource.addValue("reference_number", obj.getReference_number());
	            paramSource.addValue("chainage", obj.getChainage());
	            paramSource.addValue("executed_by", obj.getExecuted_by());
	            paramSource.addValue("impacted_contract_id_fk", obj.getImpacted_contract_id_fk());
	            paramSource.addValue("requirement_stage_fk", obj.getRequirement_stage_fk());
	            paramSource.addValue("impacted_element", obj.getImpacted_element());
	            paramSource.addValue("affected_structures", obj.getAffected_structures());
	            paramSource.addValue("planned_completion_date", obj.getPlanned_completion_date());
	            paramSource.addValue("scope", parseNumericOrNull(obj.getScope(), "Scope"));
	            paramSource.addValue("completed", parseNumericOrNull(obj.getCompleted(), "Completed"));
	            paramSource.addValue("unit_fk", obj.getUnit_fk());
	            paramSource.addValue("start_date", obj.getStart_date());
	            paramSource.addValue("shifting_status_fk", obj.getShifting_status_fk());
	            paramSource.addValue("shifting_completion_date", obj.getShifting_completion_date());
	            paramSource.addValue("remarks", obj.getRemarks());
	            paramSource.addValue("created_by_user_id_fk", obj.getCreated_by_user_id_fk());
	            paramSource.addValue("latitude", parseNumericOrNull(obj.getLatitude(), "Latitude"));
	            paramSource.addValue("longitude", parseNumericOrNull(obj.getLongitude(), "Longitude"));

	            if (StringUtils.hasText(utility_shifting_id)) {
	                // ✅ Record already exists → UPDATE
	                obj.setUtility_shifting_id(utility_shifting_id);
	                paramSource.addValue("utility_shifting_id", obj.getUtility_shifting_id());

	                count = namedParamJdbcTemplate.update(updatetQry, paramSource);

	                if (count == 0) {
	                    throw new IllegalStateException(
	                            "Update failed: no row found for utility_shifting_id " + obj.getUtility_shifting_id());
	                }

	            } else {
	                // ✅ New record → INSERT with freshly generated ID
	                String usId = getAutoGeneratedUSId(obj);
	                obj.setUtility_shifting_id(usId);
	                paramSource.addValue("utility_shifting_id", obj.getUtility_shifting_id());

	                count = namedParamJdbcTemplate.update(insertQry, paramSource);

	                if (count == 0) {
	                    throw new IllegalStateException(
	                            "Insert failed for utility_shifting_id " + obj.getUtility_shifting_id());
	                }
	            }

	            if (!StringUtils.isEmpty(obj.getProcessList()) && obj.getProcessList().size() > 0) {
	                subRow = sheet1;

	                
	                String comInsertQry = "INSERT INTO utility_shifting_progress"
	                        + "( utility_shifting_id, progress_date, progress_of_work) " + "VALUES"
	                        + "(:utility_shifting_id, CAST(NULLIF(:progress_date,'') AS DATE), :progress_of_work)";

	                String comUpdateQry = "UPDATE utility_shifting_progress SET "
	                        + " progress_date = CAST(NULLIF(:progress_date,'') AS DATE), progress_of_work = :progress_of_work "
	                        + "WHERE utility_shifting_id = :utility_shifting_id";
	                
	                for (UtilityShifting obj1 : obj.getProcessList()) {
	                    // ensure the progress row is linked to the correct parent id
	                    obj1.setUtility_shifting_id(obj.getUtility_shifting_id());

	                    String table_name1 = "utility_shifting_progress";
	                    String rr_id1 = checkLAIdMethod(obj1, table_name1);
	                    sheet = 2;
	                    subRow++;

	                    SqlParameterSource progressParamSource = new BeanPropertySqlParameterSource(obj1);

	                    if (!StringUtils.isEmpty(rr_id1)) {
	                        count = namedParamJdbcTemplate.update(comUpdateQry, progressParamSource);
	                    } else {
	                        count = namedParamJdbcTemplate.update(comInsertQry, progressParamSource);
	                    }
	                }
	                sheet1 = sheet1 + obj.getProcessList().size();
	            }
	        }
	        count = ussList.size();

	    } catch (Exception e) {
	        errMsg = "Something went wrong. Please try with correct data ";
	        e.printStackTrace();
	        logger.error("uploadUtilityShiftingData() failed: " + e.getMessage(), e);
	    }

	    String arr[] = new String[5];
	    arr[0] = errMsg;
	    arr[1] = String.valueOf(count);
	    arr[2] = String.valueOf(row);
	    arr[3] = String.valueOf(sheet);
	    arr[4] = String.valueOf(subRow);
	    return arr;
	}

	private String checkLAIdMethod(UtilityShifting obj, String table_name) throws Exception {
	    String usId = null;
	    String column_name = "utility_shifting_id";
	    try {
	        String qry = "select " + column_name + " as utility_shifting_id from " + table_name + " where "
	                + column_name + " = ? ";
	        List<UtilityShifting> dObjList = jdbcTemplate.query(qry, new Object[] { obj.getUtility_shifting_id() },
	                new BeanPropertyRowMapper<UtilityShifting>(UtilityShifting.class));
	        if (dObjList != null && dObjList.size() > 0) {
	            usId = dObjList.get(0).getUtility_shifting_id();
	            if (!StringUtils.isEmpty(obj.getProject_id_fk()) && table_name.equals("utility_shifting")) {
	                qry = qry + " and project_id_fk = ? ";
	                dObjList = jdbcTemplate.query(qry,
	                        new Object[] { obj.getUtility_shifting_id(), obj.getProject_id_fk() },
	                        new BeanPropertyRowMapper<UtilityShifting>(UtilityShifting.class));
	                // fixed: if the project-scoped query finds no match, usId must be reset to null
	                // instead of keeping the stale value from the ID-only match above
	                usId = (dObjList != null && dObjList.size() > 0) ? dObjList.get(0).getUtility_shifting_id() : null;
	            }
	        }
	    } catch (Exception e) {
	        usId = null;
	        throw new Exception(e);
	    }
	    return usId;
	}
	private String getWorkId(UtilityShifting obj) throws Exception {
	    PreparedStatement stmt = null;
	    ResultSet rs = null;
	    String val = null;
	    Connection connection = null;
	    try {
	        connection = jdbcTemplate.getDataSource().getConnection();
	        String qry = "select project_id from project where project_name = ? or project_name = ? ";
	        stmt = connection.prepareStatement(qry);
	        stmt.setString(1, obj.getProject_name());
	        stmt.setString(2, obj.getProject_name());

	        rs = stmt.executeQuery();
	        if (rs.next()) {
	            val = rs.getString("work_id");
	        }
	    } catch (Exception e) {
	        throw new Exception(e);
	    } finally {
	        DBConnectionHandler.closeJDBCResoucrs(connection, stmt, rs);
	    }
	    return val;
	}

	private String getProjectIdFromName(UtilityShifting obj) throws Exception {
	    PreparedStatement stmt = null;
	    ResultSet rs = null;
	    String val = null;
	    Connection connection = null;
	    try {
	        connection = jdbcTemplate.getDataSource().getConnection();
	        String qry = "SELECT project_id FROM project WHERE project_name = ?";
	        stmt = connection.prepareStatement(qry);
	        stmt.setString(1, obj.getProject_name());
	        rs = stmt.executeQuery();
	        if (rs.next()) {
	            val = rs.getString("project_id");
	        }
	    } catch (Exception e) {
	        throw new Exception(e);
	    } finally {
	        DBConnectionHandler.closeJDBCResoucrs(connection, stmt, rs);
	    }
	    return val;
	}

	private String getContractId(UtilityShifting obj) throws Exception {
	    PreparedStatement stmt = null;
	    ResultSet rs = null;
	    String val = null;
	    Connection connection = null;
	    try {
	        connection = jdbcTemplate.getDataSource().getConnection();
	        String qry = "select contract_id from contract where contract_name = ? or contract_short_name = ? ";
	        stmt = connection.prepareStatement(qry);
	        stmt.setString(1, obj.getContract_short_name());
	        stmt.setString(2, obj.getContract_short_name());

	        rs = stmt.executeQuery();
	        if (rs.next()) {
	            val = rs.getString("contract_id");
	        }
	    } catch (Exception e) {
	        throw new Exception(e);
	    } finally {
	        DBConnectionHandler.closeJDBCResoucrs(connection, stmt, rs);
	    }
	    return val;
	}

	private String getHodUserId(UtilityShifting obj) throws Exception {
	    PreparedStatement stmt = null;
	    ResultSet rs = null;
	    String val = null;
	    Connection connection = null;
	    try {
	        connection = jdbcTemplate.getDataSource().getConnection();
	        // PostgreSQL: [user] -> "user"
	        String qry = "select user_id from \"user\" where user_type_fk = 'HOD' and designation = ? ";
	        stmt = connection.prepareStatement(qry);
	        stmt.setString(1, obj.getDesignation());

	        rs = stmt.executeQuery();
	        if (rs.next()) {
	            val = rs.getString("user_id");
	        }
	    } catch (Exception e) {
	        throw new Exception(e);
	    } finally {
	        DBConnectionHandler.closeJDBCResoucrs(connection, stmt, rs);
	    }
	    return val;
	}
	
	@Override
	public boolean checkUtilityIdExists(String utilityShiftingId) throws Exception {
	    try {
	        // PostgreSQL: COUNT(*) returns bigint - cast to INTEGER so queryForObject(...,Integer.class) below still works
	        String qry = "SELECT CAST(COUNT(*) AS INTEGER) FROM utility_shifting WHERE utility_shifting_id = ?";
	        int count = jdbcTemplate.queryForObject(qry, Integer.class, utilityShiftingId);
	        return count > 0;
	    } catch (Exception e) {
	        throw new Exception(e);
	    }
	}
	private String getWorkCode(UtilityShifting obj)throws Exception {
		PreparedStatement stmt = null;
		ResultSet rs = null;
		String val = null;
		Connection connection = null;
		try {
			connection = jdbcTemplate.getDataSource().getConnection();
			String qry = "select project_id from project where project_id = ? ";
			stmt = connection.prepareStatement(qry);
			stmt.setString(1, obj.getProject_id_fk());
			
			rs = stmt.executeQuery();  
			if(rs.next()) {
				val = rs.getString("work_code");
			}
		}catch(Exception e){ 
			throw new Exception(e);
		}finally {
			DBConnectionHandler.closeJDBCResoucrs(connection, stmt, rs);
		}
		return val;
	}
	
	public List<UtilityShifting> getRRCoordinates(UtilityShifting obj) throws Exception {
	    List<UtilityShifting> objList = null;

	    try {

	        if (obj.getProject_id_fk() == null || obj.getProject_id_fk().trim().isEmpty()) {
	            throw new Exception("Project ID is null or empty.");
	        }

	        if (obj.getChainage() == null || obj.getChainage().trim().isEmpty()) {
	            throw new Exception("Chainage is null or empty.");
	        }

	        if (getCoordinatesCount(obj) > 0) {

	            String qry = "SELECT latitude, longitude " +
	                         "FROM chainages_master " +
	                         "WHERE project_id = ? " +
	                         "AND chainages = ?";

	            objList = jdbcTemplate.query(
	                    qry,
	                    new BeanPropertyRowMapper<>(UtilityShifting.class),
	                    obj.getProject_id_fk(),
	                    obj.getChainage());

	        } else {

	        	String qry =
	        		    "SELECT string_agg(chainages, ',') AS chainage, " +
	        		    "string_agg(latitude, ',') AS latitude, " +
	        		    "string_agg(longitude, ',') AS longitude " +
	        		    "FROM chainages_master " +
	        		    "WHERE project_id = ? " +
	        		    "AND id BETWEEN " +
	        		    "(SELECT MIN(id)-1 FROM chainages_master " +
	        		    " WHERE project_id = ? " +
	        		    " AND CAST(trim(split_part(chainages,'-',1)) AS DECIMAL(18,2)) >= " +
	        		    "     CAST(trim(split_part(?,'-',1)) AS DECIMAL(18,2))) " +
	        		    "AND " +
	        		    "(SELECT MIN(id) FROM chainages_master " +
	        		    " WHERE project_id = ? " +
	        		    " AND CAST(trim(split_part(chainages,'-',1)) AS DECIMAL(18,2)) >= " +
	        		    "     CAST(trim(split_part(?,'-',1)) AS DECIMAL(18,2)))";

	            objList = jdbcTemplate.query(
	                    qry,
	                    new BeanPropertyRowMapper<>(UtilityShifting.class),
	                    obj.getProject_id_fk(),
	                    obj.getProject_id_fk(),
	                    obj.getChainage(),
	                    obj.getProject_id_fk(),
	                    obj.getChainage());
	        }

	    } catch (Exception e) {
	        e.printStackTrace();
	        throw new Exception(e);
	    }

	    return objList;
	}	
	
	public int getCoordinatesCount(UtilityShifting obj) throws Exception
	{
		int count=0;
		try {
			// PostgreSQL: COUNT(*) returns bigint - cast to INTEGER so the (int) cast below still works
			String qry = "select CAST(count(*) AS INTEGER) from chainages_master where project_id='"+obj.getProject_id_fk()+"' and chainages='"+obj.getChainage()+"'";
			count = (int) jdbcTemplate.queryForObject(qry, int.class);
		} catch (Exception e) {
			throw new Exception(e);
		}		
		return count;
	}

	@Override
	public List<UtilityShifting> getRDetailsListByIds(List<String> ids) throws Exception {
		// TODO Auto-generated method stub
		return null;
	}
	
}
