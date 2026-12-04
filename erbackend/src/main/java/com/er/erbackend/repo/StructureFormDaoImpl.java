package com.er.erbackend.repo;

import java.sql.PreparedStatement;

import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Map;


import javax.sql.DataSource;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.BatchPreparedStatementSetter;
import org.springframework.jdbc.core.BeanPropertyRowMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.namedparam.BeanPropertySqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.jdbc.datasource.DataSourceTransactionManager;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.TransactionStatus;
import org.springframework.transaction.support.DefaultTransactionDefinition;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import com.er.erbackend.DTO.FormHistory;
import com.er.erbackend.DTO.Structure;
import com.er.erbackend.common.CommonConstants;
import com.er.erbackend.common.CommonConstants2;
import com.er.erbackend.common.CommonMethods;
import com.er.erbackend.common.FileUploads;

@Repository
public class StructureFormDaoImpl implements IStructureFormDao{
	
	
	
	@Autowired
	DataSource dataSource;
	
	@Autowired
	JdbcTemplate jdbcTemplate ;
	
//	@Autowired
//	MessagesDao messagesDao;
//	
    @Autowired
    IFormsHistoryDao formsHistoryDao;
	
	@Autowired
	public PlatformTransactionManager transactionManager;

	private String buildInClause(String input) {
		if (input == null || input.trim().isEmpty()) return "";

		String[] values = input.split(",");
		StringBuilder placeholders = new StringBuilder();

		for (int i = 0; i < values.length; i++) {
			placeholders.append("?");
			if (i < values.length - 1) {
				placeholders.append(",");
			}
		}

		return placeholders.toString();
	}



@Override
public List<Structure> getStructuresList(Structure obj, int startIndex, int offset, String searchParameter)
        throws Exception {

    List<Structure> objsList = null;

    try {

        String qry = "SELECT DISTINCT s.structure_id, s.project_id_fk, cp.contract_id_fk, "
                + "c.contract_name, c.contract_short_name, s.structure_name, "
                + "s.structure, s.work_status_fk, s.structure_type_fk "
                + "FROM structure s "
                + "LEFT JOIN structure_contract_responsible_people cp "
                + "ON s.structure_id = cp.structure_id_fk "
                + "LEFT JOIN contract c "
                + "ON cp.contract_id_fk = c.contract_id "
                + "WHERE s.structure_id IS NOT NULL "
                + "AND s.status <> 'Inactive' ";

        int arrSize = 0;

        // Work Status Filter
        if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getWork_status_fk())) {

            String[] vals = obj.getWork_status_fk().split(",");
            qry += " AND s.work_status_fk IN (" + buildInClause(obj.getWork_status_fk()) + ")";
            arrSize += vals.length;
        }

        // Contract Filter
        if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {

            String[] vals = obj.getContract_id_fk().split(",");
            qry += " AND cp.contract_id_fk IN (" + buildInClause(obj.getContract_id_fk()) + ")";
            arrSize += vals.length;
        }

        // Structure Type Filter
        if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStructure_type_fk())) {

            String[] vals = obj.getStructure_type_fk().split(",");
            qry += " AND s.structure_type_fk IN (" + buildInClause(obj.getStructure_type_fk()) + ")";
            arrSize += vals.length;
        }

        // User Role Filter
        if (!StringUtils.isEmpty(obj)
                && !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())
                && !CommonConstants.USER_TYPE_HOD.equals(obj.getUser_type_fk())
                && !CommonConstants.USER_TYPE_DYHOD.equals(obj.getUser_type_fk())) {

            qry += " AND (cp.responsible_people_id_fk = ? "
                    + "OR cp.structure_id_fk IS NULL) ";

            arrSize++;
        }

        // Search Filter
        if (!StringUtils.isEmpty(searchParameter)) {

            qry += " AND (COALESCE(cp.contract_id_fk,'') LIKE ? "
                    + "OR COALESCE(c.contract_short_name,'') LIKE ? "
                    + "OR COALESCE(s.work_status_fk,'') LIKE ? "
                    + "OR COALESCE(s.structure_type_fk,'') LIKE ? "
                    + "OR COALESCE(s.structure,'') LIKE ? "
                    + "OR COALESCE(s.structure_name,'') LIKE ? "
                    + "OR COALESCE(s.project_id_fk,'') LIKE ?) ";

            arrSize += 7;
        }

        // Pagination
        if (startIndex >= 0 && offset > 0) {

            qry += " ORDER BY s.structure_id ASC OFFSET ? ROWS FETCH NEXT ? ROWS ONLY ";

            arrSize += 2;

        } else {

            qry += " ORDER BY s.structure_id ASC ";
        }

        Object[] pValues = new Object[arrSize];

        int i = 0;

        // Work Status Parameters
        if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getWork_status_fk())) {

            String[] vals = obj.getWork_status_fk().split(",");

            for (String v : vals) {
                pValues[i++] = v.trim();
            }
        }

        // Contract Parameters
        if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {

            String[] vals = obj.getContract_id_fk().split(",");

            for (String v : vals) {
                pValues[i++] = v.trim();
            }
        }

        // Structure Type Parameters
        if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStructure_type_fk())) {

            String[] vals = obj.getStructure_type_fk().split(",");

            for (String v : vals) {
                pValues[i++] = v.trim();
            }
        }

        // User Parameter
        if (!StringUtils.isEmpty(obj)
                && !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())
                && !CommonConstants.USER_TYPE_HOD.equals(obj.getUser_type_fk())
                && !CommonConstants.USER_TYPE_DYHOD.equals(obj.getUser_type_fk())) {

            pValues[i++] = obj.getUser_id();
        }

        // Search Parameters
        if (!StringUtils.isEmpty(searchParameter)) {

            String search = "%" + searchParameter + "%";

            pValues[i++] = search;
            pValues[i++] = search;
            pValues[i++] = search;
            pValues[i++] = search;
            pValues[i++] = search;
            pValues[i++] = search;
            pValues[i++] = search;
        }

        // Pagination Parameters
        if (startIndex >= 0 && offset > 0) {

            pValues[i++] = startIndex;
            pValues[i++] = offset;
        }

        objsList = jdbcTemplate.query(
                qry,
                pValues,
                new BeanPropertyRowMapper<Structure>(Structure.class)
        );

    } catch (Exception e) {

        e.printStackTrace();
        throw new Exception(e);
    }

    return objsList;
}


@Override
public int getTotalRecords(Structure obj, String searchParameter) throws Exception {

    int totalRecords = 0;

    try {

        String qry = "SELECT COUNT(DISTINCT s.structure_id) "
                + "FROM structure s "
                + "LEFT JOIN structure_contract_responsible_people cp "
                + "ON s.structure_id = cp.structure_id_fk "
                + "LEFT JOIN contract c "
                + "ON cp.contract_id_fk = c.contract_id "
                + "WHERE s.structure_id IS NOT NULL "
                + "AND s.status <> 'Inactive' ";

        int arrSize = 0;

        // Work Status Filter
        if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getWork_status_fk())) {

            String[] vals = obj.getWork_status_fk().split(",");

            qry += " AND s.work_status_fk IN ("
                    + buildInClause(obj.getWork_status_fk()) + ")";

            arrSize += vals.length;
        }

        // Contract Filter
        if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {

            String[] vals = obj.getContract_id_fk().split(",");

            qry += " AND cp.contract_id_fk IN ("
                    + buildInClause(obj.getContract_id_fk()) + ")";

            arrSize += vals.length;
        }

        // Structure Type Filter
        if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStructure_type_fk())) {

            String[] vals = obj.getStructure_type_fk().split(",");

            qry += " AND s.structure_type_fk IN ("
                    + buildInClause(obj.getStructure_type_fk()) + ")";

            arrSize += vals.length;
        }

        // User Role Filter
        if (!StringUtils.isEmpty(obj)
                && !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())
                && !CommonConstants.USER_TYPE_HOD.equals(obj.getUser_type_fk())
                && !CommonConstants.USER_TYPE_DYHOD.equals(obj.getUser_type_fk())) {

            qry += " AND (cp.responsible_people_id_fk = ? "
                    + "OR cp.structure_id_fk IS NULL) ";

            arrSize++;
        }

        // Search Filter
        if (!StringUtils.isEmpty(searchParameter)) {

            qry += " AND (COALESCE(cp.contract_id_fk,'') LIKE ? "
                    + "OR COALESCE(c.contract_short_name,'') LIKE ? "
                    + "OR COALESCE(s.work_status_fk,'') LIKE ? "
                    + "OR COALESCE(s.structure_type_fk,'') LIKE ? "
                    + "OR COALESCE(s.structure,'') LIKE ? "
                    + "OR COALESCE(s.structure_name,'') LIKE ? "
                    + "OR COALESCE(s.project_id_fk,'') LIKE ?) ";

            arrSize += 7;
        }

        Object[] pValues = new Object[arrSize];

        int i = 0;

        // Work Status Parameters
        if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getWork_status_fk())) {

            String[] vals = obj.getWork_status_fk().split(",");

            for (String v : vals) {
                pValues[i++] = v.trim();
            }
        }

        // Contract Parameters
        if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {

            String[] vals = obj.getContract_id_fk().split(",");

            for (String v : vals) {
                pValues[i++] = v.trim();
            }
        }

        // Structure Type Parameters
        if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStructure_type_fk())) {

            String[] vals = obj.getStructure_type_fk().split(",");

            for (String v : vals) {
                pValues[i++] = v.trim();
            }
        }

        // User Parameter
        if (!StringUtils.isEmpty(obj)
                && !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())
                && !CommonConstants.USER_TYPE_HOD.equals(obj.getUser_type_fk())
                && !CommonConstants.USER_TYPE_DYHOD.equals(obj.getUser_type_fk())) {

            pValues[i++] = obj.getUser_id();
        }

        // Search Parameters
        if (!StringUtils.isEmpty(searchParameter)) {

            String search = "%" + searchParameter + "%";

            pValues[i++] = search;
            pValues[i++] = search;
            pValues[i++] = search;
            pValues[i++] = search;
            pValues[i++] = search;
            pValues[i++] = search;
            pValues[i++] = search;
        }

        totalRecords = jdbcTemplate.queryForObject(
                qry,
                pValues,
                Integer.class
        );

    } catch (Exception e) {

        e.printStackTrace();
        throw new Exception(e);
    }

    return totalRecords;
}


@Override
public List<Structure> getWorkStatusListForFilter(Structure obj) throws Exception {

    List<Structure> objsList = null;

    try {

        String qry = "SELECT DISTINCT s.work_status_fk "
                + "FROM structure s "
                + "LEFT JOIN structure_contract_responsible_people cp "
                + "ON cp.structure_id_fk = s.structure_id "
                + "LEFT JOIN contract c "
                + "ON cp.contract_id_fk = c.contract_id "
                + "WHERE s.structure_id IS NOT NULL "
                + "AND s.status <> 'Inactive' ";

        int arrSize = 0;

        // Work Status Filter
        if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getWork_status_fk())) {

            String[] vals = obj.getWork_status_fk().split(",");

            qry += " AND s.work_status_fk IN ("
                    + buildInClause(obj.getWork_status_fk()) + ")";

            arrSize += vals.length;
        }

        // Project Filter
        if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {

            qry += " AND s.project_id_fk = ? ";

            arrSize++;
        }

        // Contract Filter
        if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {

            String[] vals = obj.getContract_id_fk().split(",");

            qry += " AND cp.contract_id_fk IN ("
                    + buildInClause(obj.getContract_id_fk()) + ")";

            arrSize += vals.length;
        }

        // User Role Filter
        if (!StringUtils.isEmpty(obj)
                && !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())
                && !CommonConstants.USER_TYPE_HOD.equals(obj.getUser_type_fk())
                && !CommonConstants.USER_TYPE_DYHOD.equals(obj.getUser_type_fk())) {

            qry += " AND (cp.responsible_people_id_fk = ? "
                    + "OR cp.structure_id_fk IS NULL) ";

            arrSize++;
        }

        qry += " GROUP BY s.work_status_fk ORDER BY s.work_status_fk ";

        Object[] pValues = new Object[arrSize];

        int i = 0;

        // Work Status Parameters
        if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getWork_status_fk())) {

            String[] vals = obj.getWork_status_fk().split(",");

            for (String v : vals) {
                pValues[i++] = v.trim();
            }
        }

        // Project Parameter
        if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {

            pValues[i++] = obj.getProject_id_fk();
        }

        // Contract Parameters
        if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {

            String[] vals = obj.getContract_id_fk().split(",");

            for (String v : vals) {
                pValues[i++] = v.trim();
            }
        }

        // User Parameter
        if (!StringUtils.isEmpty(obj)
                && !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())
                && !CommonConstants.USER_TYPE_HOD.equals(obj.getUser_type_fk())
                && !CommonConstants.USER_TYPE_DYHOD.equals(obj.getUser_type_fk())) {

            pValues[i++] = obj.getUser_id();
        }

        objsList = jdbcTemplate.query(
                qry,
                pValues,
                new BeanPropertyRowMapper<Structure>(Structure.class)
        );

    } catch (Exception e) {

        e.printStackTrace();
        throw new Exception(e);
    }

    return objsList;
}


@Override
public List<Structure> getContractsListForFilter(Structure obj) throws Exception {

    List<Structure> objsList = null;

    try {

        String qry = "SELECT DISTINCT cp.contract_id_fk, "
                + "c.contract_short_name, c.contract_name "
                + "FROM structure s "
                + "LEFT JOIN structure_contract_responsible_people cp "
                + "ON cp.structure_id_fk = s.structure_id "
                + "LEFT JOIN contract c "
                + "ON cp.contract_id_fk = c.contract_id "
                + "WHERE s.status <> 'Inactive' "
                + "AND cp.contract_id_fk IS NOT NULL "
                + "AND c.contract_name IS NOT NULL "
                + "AND c.contract_id NOT LIKE '%MS%' ";

        int arrSize = 0;

        // Work Status Filter
        if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getWork_status_fk())) {

            String[] vals = obj.getWork_status_fk().split(",");

            qry += " AND s.work_status_fk IN ("
                    + buildInClause(obj.getWork_status_fk()) + ")";

            arrSize += vals.length;
        }

        // Project Filter
        if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {

            qry += " AND s.project_id_fk = ? ";

            arrSize++;
        }

        // Contract Filter
        if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {

            String[] vals = obj.getContract_id_fk().split(",");

            qry += " AND cp.contract_id_fk IN ("
                    + buildInClause(obj.getContract_id_fk()) + ")";

            arrSize += vals.length;
        }

        // User Role Filter
        if (!StringUtils.isEmpty(obj)
                && !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())
                && !CommonConstants.USER_TYPE_HOD.equals(obj.getUser_type_fk())
                && !CommonConstants.USER_TYPE_DYHOD.equals(obj.getUser_type_fk())) {

            qry += " AND (cp.responsible_people_id_fk = ? "
                    + "OR cp.structure_id_fk IS NULL) ";

            arrSize++;
        }

        qry += " ORDER BY c.contract_short_name, c.contract_name ";

        Object[] pValues = new Object[arrSize];

        int i = 0;

        // Work Status Parameters
        if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getWork_status_fk())) {

            String[] vals = obj.getWork_status_fk().split(",");

            for (String v : vals) {
                pValues[i++] = v.trim();
            }
        }

        // Project Parameter
        if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {

            pValues[i++] = obj.getProject_id_fk();
        }

        // Contract Parameters
        if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {

            String[] vals = obj.getContract_id_fk().split(",");

            for (String v : vals) {
                pValues[i++] = v.trim();
            }
        }

        // User Parameter
        if (!StringUtils.isEmpty(obj)
                && !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())
                && !CommonConstants.USER_TYPE_HOD.equals(obj.getUser_type_fk())
                && !CommonConstants.USER_TYPE_DYHOD.equals(obj.getUser_type_fk())) {

            pValues[i++] = obj.getUser_id();
        }

        objsList = jdbcTemplate.query(
                qry,
                pValues,
                new BeanPropertyRowMapper<Structure>(Structure.class)
        );

    } catch (Exception e) {

        e.printStackTrace();
        throw new Exception(e);
    }

    return objsList;
}

	

@Override
public List<Structure> getStructureTypeListForFilter(Structure obj) throws Exception {

    List<Structure> objsList = null;

    try {

        String qry = "SELECT DISTINCT s.structure_type_fk AS structure_type "
                + "FROM structure s "
                + "LEFT JOIN structure_contract_responsible_people cp "
                + "ON cp.structure_id_fk = s.structure_id "
                + "LEFT JOIN contract c "
                + "ON cp.contract_id_fk = c.contract_id "
                + "WHERE s.structure_id IS NOT NULL "
                + "AND s.status <> 'Inactive' ";

        int arrSize = 0;

        // Work Status Filter
        if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getWork_status_fk())) {

            String[] vals = obj.getWork_status_fk().split(",");

            qry += " AND s.work_status_fk IN ("
                    + buildInClause(obj.getWork_status_fk()) + ")";

            arrSize += vals.length;
        }

        // Project Filter
        if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {

            qry += " AND s.project_id_fk = ? ";

            arrSize++;
        }

        // Contract Filter
        if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {

            String[] vals = obj.getContract_id_fk().split(",");

            qry += " AND cp.contract_id_fk IN ("
                    + buildInClause(obj.getContract_id_fk()) + ")";

            arrSize += vals.length;
        }

        // User Role Filter
        if (!StringUtils.isEmpty(obj)
                && !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())
                && !CommonConstants.USER_TYPE_HOD.equals(obj.getUser_type_fk())
                && !CommonConstants.USER_TYPE_DYHOD.equals(obj.getUser_type_fk())) {

            qry += " AND (cp.responsible_people_id_fk = ? "
                    + "OR cp.structure_id_fk IS NULL) ";

            arrSize++;
        }

        qry += " GROUP BY s.structure_type_fk "
                + "ORDER BY s.structure_type_fk ";

        Object[] pValues = new Object[arrSize];

        int i = 0;

        // Work Status Parameters
        if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getWork_status_fk())) {

            String[] vals = obj.getWork_status_fk().split(",");

            for (String v : vals) {
                pValues[i++] = v.trim();
            }
        }

        // Project Parameter
        if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {

            pValues[i++] = obj.getProject_id_fk();
        }

        // Contract Parameters
        if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getContract_id_fk())) {

            String[] vals = obj.getContract_id_fk().split(",");

            for (String v : vals) {
                pValues[i++] = v.trim();
            }
        }

        // User Parameter
        if (!StringUtils.isEmpty(obj)
                && !CommonConstants.ROLE_CODE_IT_ADMIN.equals(obj.getUser_role_code())
                && !CommonConstants.USER_TYPE_HOD.equals(obj.getUser_type_fk())
                && !CommonConstants.USER_TYPE_DYHOD.equals(obj.getUser_type_fk())) {

            pValues[i++] = obj.getUser_id();
        }

        objsList = jdbcTemplate.query(
                qry,
                pValues,
                new BeanPropertyRowMapper<Structure>(Structure.class)
        );

    } catch (Exception e) {

        e.printStackTrace();
        throw new Exception(e);
    }

    return objsList;
}


	@Override
	public List<Structure> getStructureDetailsLocations(Structure obj) throws Exception {
		List<Structure> objsList = null;
		try {
			String qry = "select fob_details_location from fob_details_location ";
			objsList = jdbcTemplate.query( qry, new BeanPropertyRowMapper<Structure>(Structure.class));			
		}catch(Exception e){ 
			throw new Exception(e);
		}
		return objsList;
	}

	@Override
	public List<Structure> getStructureDetailsTypes(Structure obj) throws Exception {
		List<Structure> objsList = null;
		try {
			String qry = "select fob_details_type from fob_details_type ";
			objsList = jdbcTemplate.query( qry, new BeanPropertyRowMapper<Structure>(Structure.class));			
		}catch(Exception e){ 
			throw new Exception(e);
		}
		return objsList;
	}
//
//	@Override
//	public Structure getStructuresFormDetails(Structure obj) throws Exception {
//		Structure structure = null;
//		try {
//			String qry = "select structure_id, s.project_id_fk, structure_type_fk, structure,p.project_name,  "
//					+ "s.work_status_fk,s.structure_name,s.latitude as latitude,s.longitude as longitude,  FORMAT(s.target_date,'dd-MM-yyyy') AS target_date, "
//					+ "s.estimated_cost,s.completion_cost,s.completion_cost_units,FORMAT(s.commissioning_date,'dd-MM-yyyy') AS commissioning_date,FORMAT(s.actual_completion_date,'dd-MM-yyyy') AS actual_completion_date, s.estimated_cost_units,"
//					+ " FORMAT(s.construction_start_date,'dd-MM-yyyy') AS construction_start_date, FORMAT(s.revised_completion,'dd-MM-yyyy') AS revised_completion, s.remarks "
//					+ "from structure s " + 
//					"left join project p on s.project_id_fk = p.project_id where s.status <> 'Inactive' and structure_id is not null " ; 
//			int arrSize = 0;
//			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStructure_id())) {
//				qry = qry + " and structure_id = ? ";
//				arrSize++;
//			}
//			Object[] pValues = new Object[arrSize];
//			int i = 0;
//			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStructure_id())) {
//				pValues[i++] = obj.getStructure_id();
//			}
//			structure = (Structure)jdbcTemplate.queryForObject(qry, pValues, new BeanPropertyRowMapper<Structure>(Structure.class));	
//			if(!StringUtils.isEmpty(structure) && !StringUtils.isEmpty(structure.getStructure_id())) {
//				if(!StringUtils.isEmpty(structure)) {
//					String executivesQry ="select DISTINCT structure_id_fk as structure_id,contract_id_fk,contract_short_name from structure_contract_responsible_people sp left join contract c on c.contract_id = sp.contract_id_fk where  structure_id_fk = ? ";
//					List<Structure> executivesList = jdbcTemplate.query( executivesQry,new Object[] {structure.getStructure_id()}, new BeanPropertyRowMapper<Structure>(Structure.class));
//					structure.setExecutivesList(executivesList);
//					for(Structure peopleList : structure.getExecutivesList()) {
//						String peopleQry ="select id, structure_id_fk, contract_id_fk,designation,user_name, responsible_people_id_fk from structure_contract_responsible_people sp LEFT JOIN [user] u on u.user_id=sp.responsible_people_id_fk where contract_id_fk = ? and  structure_id_fk = ? ";
//						List<Structure> peopleLists = jdbcTemplate.query( peopleQry,new Object[] {peopleList.getContract_id_fk(),peopleList.getStructure_id()}, new BeanPropertyRowMapper<Structure>(Structure.class));
//						peopleList.setResponsiblePeopleLists(peopleLists);
//					}
//				}
//				if(!StringUtils.isEmpty(structure)) {
//					String detailsQry ="select id, structure_id_fk, structure_detail, value as structure_value from structure_details sd where  structure_id_fk = ? ";
//					detailsQry = detailsQry + " and structure_detail in('Type','Location of FOB','KM','FOB Length (m)','FOB Width (m)','Platforms Connecting','No. of Staircases','No. of Skywalk','Future Provision Escalators nos') order by \r\n" + 
//							"case\r\n" + 
//							"when structure_detail='Type' then 1\r\n" + 
//							"when structure_detail='Location of FOB' then 2\r\n" + 
//							"when structure_detail='KM' then 3\r\n" + 
//							"when structure_detail='FOB Length (m)' then 4\r\n" + 
//							"when structure_detail='FOB Width (m)' then 5\r\n" + 
//							"when structure_detail='Platforms Connecting' then 6\r\n" + 
//							"when structure_detail='No. of Staircases' then 7\r\n" + 
//							"when structure_detail='No. of Skywalk' then 8\r\n" + 
//							"when structure_detail='Future Provision Escalators nos' then 9 end asc";
//
//					List<Structure> detailsList = jdbcTemplate.query( detailsQry,new Object[] {structure.getStructure_id()}, new BeanPropertyRowMapper<Structure>(Structure.class));
//					if(StringUtils.isEmpty(detailsList) || detailsList.size() == 0) {
//						detailsQry = "select structure_detail from structure_details sd " ;
//						detailsQry = detailsQry + " where structure_detail in('Type','Location of FOB','KM','FOB Length (m)','FOB Width (m)','Platforms Connecting','No. of Staircases','No. of Skywalk','Future Provision Escalators nos') "
//								+ "group by structure_detail order by case\r\n" + 
//								"when structure_detail='Type' then 1\r\n" + 
//								"when structure_detail='Location of FOB' then 2\r\n" + 
//								"when structure_detail='KM' then 3 \r\n" + 
//								"when structure_detail='FOB Length (m)' then 4\r\n" + 
//								"when structure_detail='FOB Width (m)' then 5\r\n" + 
//								"when structure_detail='Platforms Connecting' then 6\r\n" + 
//								"when structure_detail='No. of Staircases' then 7\r\n" + 
//								"when structure_detail='No. of Skywalk' then 8\r\n" + 
//								"when structure_detail='Future Provision Escalators nos' then 9 end asc";
//						
//						detailsList = jdbcTemplate.query(detailsQry, new Object[] {}, new BeanPropertyRowMapper<Structure>(Structure.class));
//					}
//					structure.setStructureDetailsList(detailsList);
//				}
//				
//				if(!StringUtils.isEmpty(structure)) {
//						String detailsQry ="select id, structure_id_fk, structure_detail, value as structure_value from structure_details sd where  structure_id_fk = ? "
//								+ "and structure_detail not in('Type','Location of FOB','KM','FOB Length (m)','FOB Width (m)','Platforms Connecting','No. of Staircases','No. of Skywalk','Future Provision Escalators nos') " ;
//						List<Structure> detailsList = jdbcTemplate.query( detailsQry,new Object[] {structure.getStructure_id()}, new BeanPropertyRowMapper<Structure>(Structure.class));
//						structure.setStructureDetailsList1(detailsList);
//				}
//				
//				if(!StringUtils.isEmpty(structure)) {
//					String documentsQry ="select id as structure_file_id, structure_id_fk, name, attachment,structure_file_type_fk,created_date from structure_documents d where  structure_id_fk = ? ";
//					List<Structure> documentsList = jdbcTemplate.query( documentsQry,new Object[] {structure.getStructure_id()}, new BeanPropertyRowMapper<Structure>(Structure.class));
//					structure.setDocumentsList(documentsList);
//				}
//			}
//		}catch(Exception e) {
//			e.printStackTrace();
//			throw new Exception(e);
//		}
//		return structure;
//	}
	
	@Override
	public Structure getStructuresFormDetails(Structure obj) throws Exception {
		Structure structure = null;
		try {
			// FIX: TO_CHAR replaces FORMAT (PostgreSQL syntax)
			// FIX: ?::integer casts the String parameter to INTEGER everywhere
			//      structure_id, contract_id_fk etc. are INTEGER columns in PostgreSQL
			//      but getStructure_id() / getContract_id_fk() return String in Java.
			//      PostgreSQL is strict — it refuses implicit String→Integer coercion.
			String qry = "SELECT structure_id, s.project_id_fk, structure_type_fk, structure, p.project_name, "
					+ "s.work_status_fk, s.structure_name, s.latitude AS latitude, s.longitude AS longitude, "
					+ "TO_CHAR(s.target_date, 'DD-MM-YYYY') AS target_date, "
					+ "s.estimated_cost, s.completion_cost, s.completion_cost_units, "
					+ "TO_CHAR(s.commissioning_date, 'DD-MM-YYYY') AS commissioning_date, "
					+ "TO_CHAR(s.actual_completion_date, 'DD-MM-YYYY') AS actual_completion_date, "
					+ "s.estimated_cost_units, "
					+ "TO_CHAR(s.construction_start_date, 'DD-MM-YYYY') AS construction_start_date, "
					+ "TO_CHAR(s.revised_completion, 'DD-MM-YYYY') AS revised_completion, "
					+ "s.remarks "
					+ "FROM structure s "
					+ "LEFT JOIN project p ON s.project_id_fk = p.project_id "
					+ "WHERE s.status <> 'Inactive' AND structure_id IS NOT NULL ";

			int arrSize = 0;
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStructure_id())) {
				qry = qry + " AND structure_id = ?::integer ";
				arrSize++;
			}
			Object[] pValues = new Object[arrSize];
			int i = 0;
			if (!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getStructure_id())) {
				pValues[i++] = obj.getStructure_id();
			}
			structure = (Structure) jdbcTemplate.queryForObject(qry, pValues,
					new BeanPropertyRowMapper<Structure>(Structure.class));

			if (!StringUtils.isEmpty(structure) && !StringUtils.isEmpty(structure.getStructure_id())) {

				// ---- Executives ----
				if (!StringUtils.isEmpty(structure)) {
					String executivesQry = "SELECT DISTINCT structure_id_fk AS structure_id, contract_id_fk, contract_short_name "
							+ "FROM structure_contract_responsible_people sp "
							+ "LEFT JOIN contract c ON c.contract_id = sp.contract_id_fk "
							+ "WHERE structure_id_fk = ?::integer ";
					List<Structure> executivesList = jdbcTemplate.query(executivesQry,
							new Object[]{structure.getStructure_id()},
							new BeanPropertyRowMapper<Structure>(Structure.class));
					structure.setExecutivesList(executivesList);

					for (Structure peopleList : structure.getExecutivesList()) {
						String peopleQry = "SELECT id, structure_id_fk, contract_id_fk, designation, user_name, responsible_people_id_fk "
								+ "FROM structure_contract_responsible_people sp "
								+ "LEFT JOIN \"user\" u ON u.user_id = sp.responsible_people_id_fk "
								+ "WHERE contract_id_fk = ? AND structure_id_fk = ?::integer ";
						List<Structure> peopleLists = jdbcTemplate.query(peopleQry,
								new Object[]{peopleList.getContract_id_fk(), peopleList.getStructure_id()},
								new BeanPropertyRowMapper<Structure>(Structure.class));
						peopleList.setResponsiblePeopleLists(peopleLists);
					}
				}

				// ---- Structure Details (FOB-specific fixed list) ----
				if (!StringUtils.isEmpty(structure)) {
					String detailsQry = "SELECT id, structure_id_fk, structure_detail, value AS structure_value "
							+ "FROM structure_details sd WHERE structure_id_fk = ?::integer "
							+ "AND structure_detail IN ('Type','Location of FOB','KM','FOB Length (m)','FOB Width (m)',"
							+ "'Platforms Connecting','No. of Staircases','No. of Skywalk','Future Provision Escalators nos') "
							+ "ORDER BY CASE "
							+ "  WHEN structure_detail = 'Type' THEN 1 "
							+ "  WHEN structure_detail = 'Location of FOB' THEN 2 "
							+ "  WHEN structure_detail = 'KM' THEN 3 "
							+ "  WHEN structure_detail = 'FOB Length (m)' THEN 4 "
							+ "  WHEN structure_detail = 'FOB Width (m)' THEN 5 "
							+ "  WHEN structure_detail = 'Platforms Connecting' THEN 6 "
							+ "  WHEN structure_detail = 'No. of Staircases' THEN 7 "
							+ "  WHEN structure_detail = 'No. of Skywalk' THEN 8 "
							+ "  WHEN structure_detail = 'Future Provision Escalators nos' THEN 9 "
							+ "  ELSE 999 "
							+ "END ASC";

					List<Structure> detailsList = jdbcTemplate.query(detailsQry,
							new Object[]{structure.getStructure_id()},
							new BeanPropertyRowMapper<Structure>(Structure.class));

					if (StringUtils.isEmpty(detailsList) || detailsList.size() == 0) {
						// Fallback: return the canonical label list without values
						String fallbackQry = "SELECT structure_detail FROM structure_details "
								+ "WHERE structure_detail IN ('Type','Location of FOB','KM','FOB Length (m)','FOB Width (m)',"
								+ "'Platforms Connecting','No. of Staircases','No. of Skywalk','Future Provision Escalators nos') "
								+ "GROUP BY structure_detail "
								+ "ORDER BY CASE "
								+ "  WHEN structure_detail = 'Type' THEN 1 "
								+ "  WHEN structure_detail = 'Location of FOB' THEN 2 "
								+ "  WHEN structure_detail = 'KM' THEN 3 "
								+ "  WHEN structure_detail = 'FOB Length (m)' THEN 4 "
								+ "  WHEN structure_detail = 'FOB Width (m)' THEN 5 "
								+ "  WHEN structure_detail = 'Platforms Connecting' THEN 6 "
								+ "  WHEN structure_detail = 'No. of Staircases' THEN 7 "
								+ "  WHEN structure_detail = 'No. of Skywalk' THEN 8 "
								+ "  WHEN structure_detail = 'Future Provision Escalators nos' THEN 9 "
								+ "  ELSE 999 "
								+ "END ASC";
						detailsList = jdbcTemplate.query(fallbackQry, new Object[]{},
								new BeanPropertyRowMapper<Structure>(Structure.class));
					}
					structure.setStructureDetailsList(detailsList);
				}

				// ---- Structure Details (all other / generic rows) ----
				if (!StringUtils.isEmpty(structure)) {
					String detailsQry = "SELECT id, structure_id_fk, structure_detail, value AS structure_value "
							+ "FROM structure_details WHERE structure_id_fk = ?::integer "
							+ "AND structure_detail NOT IN ('Type','Location of FOB','KM','FOB Length (m)','FOB Width (m)',"
							+ "'Platforms Connecting','No. of Staircases','No. of Skywalk','Future Provision Escalators nos') ";
					List<Structure> detailsList = jdbcTemplate.query(detailsQry,
							new Object[]{structure.getStructure_id()},
							new BeanPropertyRowMapper<Structure>(Structure.class));
					structure.setStructureDetailsList1(detailsList);
				}

				// ---- Documents ----
				if (!StringUtils.isEmpty(structure)) {
					String documentsQry = "SELECT id AS structure_file_id, structure_id_fk, name, attachment, "
							+ "structure_file_type_fk, created_date "
							+ "FROM structure_documents WHERE structure_id_fk = ?::integer ";
					List<Structure> documentsList = jdbcTemplate.query(documentsQry,
							new Object[]{structure.getStructure_id()},
							new BeanPropertyRowMapper<Structure>(Structure.class));
					structure.setDocumentsList(documentsList);
				}

				/********************************************************************************
				 * BRIDGE DETAILS — header + child lists
				 ********************************************************************************/
				if (!StringUtils.isEmpty(structure)) {
					String bridgeDetailQry = "SELECT id AS bridge_detail_id, structure_id_fk, bridge_type, "
							+ "no_of_piers AS bridge_no_of_piers, railway_block_required "
							+ "FROM structure_bridge_detail WHERE structure_id_fk = ?::integer ";
					List<Structure> bridgeDetailList = jdbcTemplate.query(bridgeDetailQry,
							new Object[]{structure.getStructure_id()},
							new BeanPropertyRowMapper<Structure>(Structure.class));

					if (bridgeDetailList != null && bridgeDetailList.size() > 0) {
						Structure bridgeDetail = bridgeDetailList.get(0);
						structure.setBridgeDetail(bridgeDetail);

						String pierQry = "SELECT id, bridge_detail_id_fk, pier_name, foundation_type, piles, lifts "
								+ "FROM structure_bridge_pier WHERE bridge_detail_id_fk = ?::integer "
								+ "ORDER BY row_order ASC";
						List<Structure> bridgePiersList = jdbcTemplate.query(pierQry,
								new Object[]{bridgeDetail.getBridge_detail_id()},
								new BeanPropertyRowMapper<Structure>(Structure.class));
						structure.setBridgePiersList(bridgePiersList);

						String spanQry = "SELECT id, bridge_detail_id_fk, span_label, span_type, girders "
								+ "FROM structure_bridge_span WHERE bridge_detail_id_fk = ?::integer "
								+ "ORDER BY row_order ASC";
						List<Structure> bridgeSpansList = jdbcTemplate.query(spanQry,
								new Object[]{bridgeDetail.getBridge_detail_id()},
								new BeanPropertyRowMapper<Structure>(Structure.class));
						structure.setBridgeSpansList(bridgeSpansList);
					}
				}
				/********************************************************************************/
			}
		} catch (Exception e) {
			e.printStackTrace();
			throw new Exception(e);
		}
		return structure;
	}
	
	private void saveFormationDetails(Structure obj, NamedParameterJdbcTemplate namedParamJdbcTemplate) {
        String deleteQry = "DELETE from structure_formation_detail where structure_id_fk::text = :structure_id";
        namedParamJdbcTemplate.update(deleteQry, new BeanPropertySqlParameterSource(obj));

        String[] fromCh = obj.getFrom_chainages();
        String[] toCh = obj.getTo_chainages();
        String[] activityFks = obj.getActivity_fks();
        String[] sideSlopes = obj.getSide_slopes();

        int size = 0;
        if (fromCh != null) size = Math.max(size, fromCh.length);
        if (toCh != null) size = Math.max(size, toCh.length);
        if (activityFks != null) size = Math.max(size, activityFks.length);
        if (sideSlopes != null) size = Math.max(size, sideSlopes.length);

        if (size == 0) return;

        String insertQry = "INSERT INTO structure_formation_detail "
                + "(structure_id_fk, from_chainage, to_chainage, activity_fk, side_slope) "
                + "VALUES (?, ?, ?, ?, ?)";

        final int finalSize = size;
        jdbcTemplate.batchUpdate(insertQry, new BatchPreparedStatementSetter() {
            @Override
            public void setValues(PreparedStatement ps, int i) throws SQLException {
                int k = 1;
                ps.setInt(k++, Integer.parseInt(obj.getStructure_id()));
                setNullableNumeric(ps, k++, fromCh, i);
                setNullableNumeric(ps, k++, toCh, i);
                setNullableInt(ps, k++, activityFks, i);
                setNullableString(ps, k++, sideSlopes, i);
            }

            @Override
            public int getBatchSize() {
                return finalSize;
            }
        });
    }
	private void saveTrackworkDetails(Structure obj, NamedParameterJdbcTemplate namedParamJdbcTemplate) {
        String deleteQry = "DELETE from structure_trackwork_detail where structure_id_fk::text = :structure_id";
        namedParamJdbcTemplate.update(deleteQry, new BeanPropertySqlParameterSource(obj));

        String[] fromCh = obj.getFrom_chainages();
        String[] toCh = obj.getTo_chainages();
        String[] lengthTkms = obj.getLength_tkms();

        int size = 0;
        if (fromCh != null) size = Math.max(size, fromCh.length);
        if (toCh != null) size = Math.max(size, toCh.length);
        if (lengthTkms != null) size = Math.max(size, lengthTkms.length);

        if (size == 0) return;

        String insertQry = "INSERT INTO structure_trackwork_detail "
                + "(structure_id_fk, from_chainage, to_chainage, length_tkm) "
                + "VALUES (?, ?, ?, ?)";

        final int finalSize = size;
        jdbcTemplate.batchUpdate(insertQry, new BatchPreparedStatementSetter() {
            @Override
            public void setValues(PreparedStatement ps, int i) throws SQLException {
                int k = 1;
                ps.setInt(k++, Integer.parseInt(obj.getStructure_id()));
                setNullableNumeric(ps, k++, fromCh, i);
                setNullableNumeric(ps, k++, toCh, i);
                setNullableNumeric(ps, k++, lengthTkms, i);
            }

            @Override
            public int getBatchSize() {
                return finalSize;
            }
        });
    }
	private void saveStationWorkDetails(Structure obj, NamedParameterJdbcTemplate namedParamJdbcTemplate) {
        String deleteQry = "DELETE from structure_station_work_detail where structure_id_fk::text = :structure_id";
        namedParamJdbcTemplate.update(deleteQry, new BeanPropertySqlParameterSource(obj));

        String[] componentFks = obj.getComponent_fks();
        String[] availableFlags = obj.getAvailable_flags();
        String[] descriptions = obj.getStation_descriptions();

        int size = 0;
        if (componentFks != null) size = Math.max(size, componentFks.length);
        if (availableFlags != null) size = Math.max(size, availableFlags.length);
        if (descriptions != null) size = Math.max(size, descriptions.length);

        if (size == 0) return;

        String insertQry = "INSERT INTO structure_station_work_detail "
                + "(structure_id_fk, component_fk, available_flag, description) "
                + "VALUES (?, ?, ?, ?)";

        final int finalSize = size;
        jdbcTemplate.batchUpdate(insertQry, new BatchPreparedStatementSetter() {
            @Override
            public void setValues(PreparedStatement ps, int i) throws SQLException {
                int k = 1;
                ps.setInt(k++, Integer.parseInt(obj.getStructure_id()));
                setNullableInt(ps, k++, componentFks, i);
                setNullableString(ps, k++, availableFlags, i);
                setNullableString(ps, k++, descriptions, i);
            }

            @Override
            public int getBatchSize() {
                return finalSize;
            }
        });
    }

	private void saveElectrificationDetails(Structure obj, NamedParameterJdbcTemplate namedParamJdbcTemplate) {
        String deleteQry = "DELETE from structure_electrification_detail where structure_id_fk::text = :structure_id";
        namedParamJdbcTemplate.update(deleteQry, new BeanPropertySqlParameterSource(obj));

        String[] mastNumbers = obj.getMast_numbers();
        String[] chainages = obj.getChainages();

        int size = 0;
        if (mastNumbers != null) size = Math.max(size, mastNumbers.length);
        if (chainages != null) size = Math.max(size, chainages.length);

        if (size == 0) return;

        String insertQry = "INSERT INTO structure_electrification_detail "
                + "(structure_id_fk, mast_number, chainage) "
                + "VALUES (?, ?, ?)";

        final int finalSize = size;
        jdbcTemplate.batchUpdate(insertQry, new BatchPreparedStatementSetter() {
            @Override
            public void setValues(PreparedStatement ps, int i) throws SQLException {
                int k = 1;
                ps.setInt(k++, Integer.parseInt(obj.getStructure_id()));
                setNullableString(ps, k++, mastNumbers, i);
                setNullableNumeric(ps, k++, chainages, i);
            }

            @Override
            public int getBatchSize() {
                return finalSize;
            }
        });
    }

    private void saveElectricalFacilityDetails(Structure obj, NamedParameterJdbcTemplate namedParamJdbcTemplate) {
        String deleteQry = "DELETE from structure_electrical_facility_detail where structure_id_fk::text = :structure_id";
        namedParamJdbcTemplate.update(deleteQry, new BeanPropertySqlParameterSource(obj));

        String[] buildingTypeFks = obj.getBuilding_type_fks();
        String[] facilityNumbers = obj.getFacility_numbers();
        String[] chainages = obj.getChainages();

        int size = 0;
        if (buildingTypeFks != null) size = Math.max(size, buildingTypeFks.length);
        if (facilityNumbers != null) size = Math.max(size, facilityNumbers.length);
        if (chainages != null) size = Math.max(size, chainages.length);

        if (size == 0) return;

        String insertQry = "INSERT INTO structure_electrical_facility_detail "
                + "(structure_id_fk, building_type_fk, number, chainage) "
                + "VALUES (?, ?, ?, ?)";

        final int finalSize = size;
        jdbcTemplate.batchUpdate(insertQry, new BatchPreparedStatementSetter() {
            @Override
            public void setValues(PreparedStatement ps, int i) throws SQLException {
                int k = 1;
                ps.setInt(k++, Integer.parseInt(obj.getStructure_id()));
                setNullableInt(ps, k++, buildingTypeFks, i);
                setNullableString(ps, k++, facilityNumbers, i);
                setNullableNumeric(ps, k++, chainages, i);
            }

            @Override
            public int getBatchSize() {
                return finalSize;
            }
        });
    }

    // Shared helper — safely pulls array[i] or null if missing/out of bounds
    private void setNullableString(PreparedStatement ps, int paramIndex, String[] arr, int i) throws SQLException {
        String val = (arr != null && i < arr.length) ? arr[i] : null;
        if (StringUtils.isEmpty(val)) {
            ps.setNull(paramIndex, java.sql.Types.VARCHAR);
        } else {
            ps.setString(paramIndex, val);
        }
    }
 // Numeric-column variant — safely parses array[i] to BigDecimal, or NULL if missing/blank/unparseable
    private void setNullableNumeric(PreparedStatement ps, int paramIndex, String[] arr, int i) throws SQLException {
        String val = (arr != null && i < arr.length) ? arr[i] : null;
        if (StringUtils.isEmpty(val)) {
            ps.setNull(paramIndex, java.sql.Types.NUMERIC);
            return;
        }
        try {
            ps.setBigDecimal(paramIndex, new java.math.BigDecimal(val.trim()));
        } catch (NumberFormatException e) {
            ps.setNull(paramIndex, java.sql.Types.NUMERIC);
        }
    }
    
 // Integer-column variant — safely parses array[i] to int, or NULL if missing/blank/unparseable
    private void setNullableInt(PreparedStatement ps, int paramIndex, String[] arr, int i) throws SQLException {
        String val = (arr != null && i < arr.length) ? arr[i] : null;
        if (StringUtils.isEmpty(val)) {
            ps.setNull(paramIndex, java.sql.Types.INTEGER);
            return;
        }
        try {
            ps.setInt(paramIndex, Integer.parseInt(val.trim()));
        } catch (NumberFormatException e) {
            ps.setNull(paramIndex, java.sql.Types.INTEGER);
        }
    }
    @Override
	public boolean updateStructureForm(Structure obj) throws Exception {
	    boolean flag = false;
	    TransactionDefinition def = new DefaultTransactionDefinition();
	    TransactionStatus status = transactionManager.getTransaction(def);
	    try {
	        NamedParameterJdbcTemplate namedParamJdbcTemplate = new NamedParameterJdbcTemplate(dataSource);
	        String structure_id = null;

	        String qry = "UPDATE structure set "
	                + "structure =:structure,structure_name =:structure_name,structure_type_fk =:structure_type_fk,"
	                + "target_date = CASE WHEN :target_date IS NULL OR :target_date = '' THEN NULL ELSE TO_DATE(:target_date, 'DD-MM-YYYY') END,"
	                + "construction_start_date = CASE WHEN :construction_start_date IS NULL OR :construction_start_date = '' THEN NULL ELSE TO_DATE(:construction_start_date, 'DD-MM-YYYY') END,"
	                + "actual_completion_date = CASE WHEN :actual_completion_date IS NULL OR :actual_completion_date = '' THEN NULL ELSE TO_DATE(:actual_completion_date, 'DD-MM-YYYY') END,"
	                + "commissioning_date = CASE WHEN :commissioning_date IS NULL OR :commissioning_date = '' THEN NULL ELSE TO_DATE(:commissioning_date, 'DD-MM-YYYY') END,"
	                + "estimated_cost = CASE WHEN :estimated_cost IS NULL OR :estimated_cost = '' THEN NULL ELSE CAST(:estimated_cost AS double precision) END,"
	                + "completion_cost = CASE WHEN :completion_cost IS NULL OR :completion_cost = '' THEN NULL ELSE CAST(:completion_cost AS double precision) END,"
	                + "work_status_fk =:work_status_fk,"
	                + "latitude = CASE WHEN :latitude IS NULL OR :latitude = '' THEN NULL ELSE CAST(:latitude AS double precision) END,"
	                + "longitude = CASE WHEN :longitude IS NULL OR :longitude = '' THEN NULL ELSE CAST(:longitude AS double precision) END,"
	                + "remarks =:remarks,"
	                + "revised_completion = CASE WHEN :revised_completion IS NULL OR :revised_completion = '' THEN NULL ELSE TO_DATE(:revised_completion, 'DD-MM-YYYY') END,"
	                + "estimated_cost_units =:estimated_cost_units,completion_cost_units =:completion_cost_units "
	                + ",contract_id_fk =:contract_id_fk " 
	                + " where structure_id::text = :structure_id";
	        BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(obj);
	        int count = namedParamJdbcTemplate.update(qry, paramSource);
	        if (count > 0) {
	            flag = true;
	        }
	        if (flag) {

	        	String deleteQry = "DELETE from structure_details where structure_id_fk::text = :structure_id";
	            paramSource = new BeanPropertySqlParameterSource(obj);
	            count = namedParamJdbcTemplate.update(deleteQry, paramSource);

	            if (flag && !StringUtils.isEmpty(obj.getStructure_details()) && obj.getStructure_details().length > 0) {
	                obj.setStructure_details(CommonMethods.replaceEmptyByNullInSringArray(obj.getStructure_details()));
	            }
	            if (flag && !StringUtils.isEmpty(obj.getStructure_values()) && obj.getStructure_values().length > 0) {
	                obj.setStructure_values(CommonMethods.replaceEmptyByNullInSringArray(obj.getStructure_values()));
	            }

	            String[] fobDetailNames = obj.getStructure_details();
	            String[] fobDetailValues = obj.getStructure_values();

	            String qryFOBDetail = "INSERT INTO structure_details (structure_id_fk,structure_detail,value) VALUES  (?,?,?)";

	            int[] counts = jdbcTemplate.batchUpdate(qryFOBDetail,
	                    new BatchPreparedStatementSetter() {
	                        @Override
	                        public void setValues(PreparedStatement ps, int i) throws SQLException {
	                            int k = 1;
	                            ps.setInt(k++, Integer.parseInt(obj.getStructure_id()));
	                            // SAFELY get detail name
	                            String detailName = (fobDetailNames != null && fobDetailNames.length > i) ? fobDetailNames[i] : null;
	                            ps.setString(k++, detailName);
	                            // SAFELY get detail value
	                            String detailValue = (fobDetailValues != null && fobDetailValues.length > i) ? fobDetailValues[i] : null;
	                            ps.setString(k++, detailValue);
	                        }

	                        @Override
	                        public int getBatchSize() {
	                            int arraySize = 0;
	                            if (!StringUtils.isEmpty(obj.getStructure_details()) && obj.getStructure_details().length > 0) {
	                                obj.setStructure_details(CommonMethods.replaceEmptyByNullInSringArray(obj.getStructure_details()));
	                                if (arraySize < obj.getStructure_details().length) {
	                                    arraySize = obj.getStructure_details().length;
	                                }
	                            }
	                            if (!StringUtils.isEmpty(obj.getStructure_values()) && obj.getStructure_values().length > 0) {
	                                obj.setStructure_values(CommonMethods.replaceEmptyByNullInSringArray(obj.getStructure_values()));
	                                if (arraySize < obj.getStructure_values().length) {
	                                    arraySize = obj.getStructure_values().length;
	                                }
	                            }
	                            return arraySize;
	                        }
	                    });
	            String docDeleteQry = "DELETE from structure_documents where structure_id_fk::text = :structure_id";
	            paramSource = new BeanPropertySqlParameterSource(obj);
	            count = namedParamJdbcTemplate.update(docDeleteQry, paramSource);

	         
	            String document_insert_qry = "INSERT into  structure_documents ( structure_id_fk, attachment,structure_file_type_fk,name,created_date) VALUES (CAST(:structure_id AS integer),:attachment,:structure_file_type_fk,:name,CURRENT_DATE)";
	            int arraySize = 0, docArrSize = 0;

	            if (!StringUtils.isEmpty(obj.getStructureFileNames()) && obj.getStructureFileNames().length > 0) {
	                obj.setStructureFileNames(CommonMethods.replaceEmptyByNullInSringArray(obj.getStructureFileNames()));
	                if (docArrSize < obj.getStructureFileNames().length) {
	                    docArrSize = obj.getStructureFileNames().length;
	                }
	            }
	            if (!StringUtils.isEmpty(obj.getStructure_file_types()) && obj.getStructure_file_types().length > 0) {
	                obj.setStructure_file_types(CommonMethods.replaceEmptyByNullInSringArray(obj.getStructure_file_types()));
	                if (docArrSize < obj.getStructure_file_types().length) {
	                    docArrSize = obj.getStructure_file_types().length;
	                }
	            }
	            if (!StringUtils.isEmpty(obj.getStructureDocumentNames()) && obj.getStructureDocumentNames().length > 0) {
	                obj.setStructureDocumentNames(CommonMethods.replaceEmptyByNullInSringArray(obj.getStructureDocumentNames()));
	                if (docArrSize < obj.getStructureDocumentNames().length) {
	                    docArrSize = obj.getStructureDocumentNames().length;
	                }
	            }

	            // FIXED DOCUMENT PROCESSING LOOP
	            for (int i = 0; i < docArrSize; i++) {
	                // SAFELY get the file at index i
	                MultipartFile multipartFile = null;
	                if (obj.getStructureFiles() != null && i < obj.getStructureFiles().length) {
	                    multipartFile = obj.getStructureFiles()[i];
	                }

	                // SAFELY get array values at index i
	                String fileName = null;
	                String fileType = null;
	                String docName = null;

	                if (obj.getStructureFileNames() != null && i < obj.getStructureFileNames().length) {
	                    fileName = obj.getStructureFileNames()[i];
	                }
	                if (obj.getStructure_file_types() != null && i < obj.getStructure_file_types().length) {
	                    fileType = obj.getStructure_file_types()[i];
	                }
	                if (obj.getStructureDocumentNames() != null && i < obj.getStructureDocumentNames().length) {
	                    docName = obj.getStructureDocumentNames()[i];
	                }

	                // Check if we have enough data to save this document
	                boolean hasNewFile = (multipartFile != null && !multipartFile.isEmpty());
	                boolean hasFileName = !StringUtils.isEmpty(fileName);
	                boolean hasFileType = !StringUtils.isEmpty(fileType);
	                boolean hasDocName = !StringUtils.isEmpty(docName);

	                // Save only if we have required data
	                if ((hasNewFile || hasFileName) && hasFileType && hasDocName) {
	                    String saveDirectory = CommonConstants2.STRUCTURE_FILE_SAVING_PATH;

	                    // If new file uploaded, save it
	                    if (hasNewFile) {
	                        FileUploads.singleFileSaving(multipartFile, saveDirectory, fileName);
	                    }

	                    Structure fileObj = new Structure();
	                    fileObj.setAttachment(fileName);
	                    fileObj.setStructure_id(obj.getStructure_id());
	                    fileObj.setStructure_file_type_fk(fileType);
	                    fileObj.setName(docName);

	                    paramSource = new BeanPropertySqlParameterSource(fileObj);
	                    namedParamJdbcTemplate.update(document_insert_qry, paramSource);
	                }
	            }

	            String conDeleteQry = "DELETE from structure_contract_responsible_people where structure_id_fk::text = :structure_id";
	            paramSource = new BeanPropertySqlParameterSource(obj);
	            count = namedParamJdbcTemplate.update(conDeleteQry, paramSource);

	            if (!StringUtils.isEmpty(obj.getContracts_id_fk()) && obj.getContracts_id_fk().length > 0) {
	                String qry3 = "INSERT into structure_contract_responsible_people (structure_id_fk,contract_id_fk,responsible_people_id_fk) "
	                        + "VALUES (CAST(:structure_id_fk AS integer),:contract_id_fk,:responsible_people_id_fk)"; 
	                // FIXED: Add null check for contracts array
	                int len = (obj.getContracts_id_fk() != null) ? obj.getContracts_id_fk().length : 0;

	                int size = 0;
	                if (!StringUtils.isEmpty(obj.getContracts_id_fk()) && obj.getContracts_id_fk().length > 0) {
	                    obj.setContracts_id_fk(CommonMethods.replaceEmptyByNullInSringArray(obj.getContracts_id_fk()));
	                    if (size < obj.getContracts_id_fk().length) {
	                        size = obj.getContracts_id_fk().length;
	                    }
	                }
	                if (size == 1) {
	                    String joined = "";
	                    if (obj.getResponsible_people_id_fks() != null && obj.getResponsible_people_id_fks().length > 0) {
	                        joined = String.join(",", obj.getResponsible_people_id_fks());
	                    }
	                    String[] strArray = new String[]{joined};
	                    obj.setResponsible_people_id_fks(strArray);
	                }
	                if (!StringUtils.isEmpty(obj.getResponsible_people_id_fks()) && obj.getResponsible_people_id_fks().length > 0) {
	                    obj.setResponsible_people_id_fks(CommonMethods.replaceEmptyByNullInSringArray(obj.getResponsible_people_id_fks()));
	                    if (size < obj.getResponsible_people_id_fks().length) {
	                        size = obj.getResponsible_people_id_fks().length;
	                    }
	                }
	                for (int i = 0; i < size; i++) {
	                    List<String> executives = null;
	                    
	                    // SAFELY get executives at index i
	                    String execString = null;
	                    if (obj.getResponsible_people_id_fks() != null && i < obj.getResponsible_people_id_fks().length) {
	                        execString = obj.getResponsible_people_id_fks()[i];
	                    }
	                    
	                    if (!StringUtils.isEmpty(execString)) {
	                        if (execString.contains(",")) {
	                            executives = new ArrayList<String>(Arrays.asList(execString.split(",")));
	                        } else {
	                            executives = new ArrayList<String>(Arrays.asList(execString));
	                        }
	                        for (String eObj : executives) {
	                            // SAFELY get contract at index i
	                            String contractId = null;
	                            if (obj.getContracts_id_fk() != null && i < obj.getContracts_id_fk().length) {
	                                contractId = obj.getContracts_id_fk()[i];
	                            }
	                            
	                            if (!eObj.equals("null") && !StringUtils.isEmpty(contractId) && !StringUtils.isEmpty(eObj)) {
	                                Structure fileObj = new Structure();
	                                fileObj.setStructure_id_fk(obj.getStructure_id());
	                                fileObj.setContract_id_fk(contractId);
	                                fileObj.setResponsible_people_id_fk(eObj);
	                                paramSource = new BeanPropertySqlParameterSource(fileObj);
	                                namedParamJdbcTemplate.update(qry3, paramSource);
	                            }
	                        }
	                    }

	                }

	            }


					            
	            String structureType = obj.getStructure_type(); 
	            if (!StringUtils.isEmpty(structureType)) {
	                switch (structureType) {
	                    case "formation":
	                        saveFormationDetails(obj, namedParamJdbcTemplate);
	                        break;
	                    case "trackwork":
	                        saveTrackworkDetails(obj, namedParamJdbcTemplate);
	                        break;
	                    case "station_work":
	                        saveStationWorkDetails(obj, namedParamJdbcTemplate);
	                        break;
	                    case "electrification":
	                        saveElectrificationDetails(obj, namedParamJdbcTemplate);
	                        break;
	                    case "electrical_facility":
	                        saveElectricalFacilityDetails(obj, namedParamJdbcTemplate);
	                        break;
	                    default:
	                        // unmapped type (e.g. bridge) — nothing to do
	                }
	            }

	            /********************************************************************************
	             * BRIDGE DETAILS — header (structure_bridge_detail) + child tables
	             * (structure_bridge_pier, structure_bridge_span). Same delete-then-reinsert
	             * pattern as the blocks above. Only runs when bridge_type was submitted,
	             * i.e. the Structure Type selected is one of the bridge types — for any
	             * other Structure Type these three tables are simply left untouched.
	             ********************************************************************************/

	            String deleteBridgePiersQry = "DELETE FROM structure_bridge_pier "
	                    + "WHERE bridge_detail_id_fk IN (SELECT id FROM structure_bridge_detail WHERE structure_id_fk::text = :structure_id)";
	            paramSource = new BeanPropertySqlParameterSource(obj);
	            namedParamJdbcTemplate.update(deleteBridgePiersQry, paramSource);

	            String deleteBridgeSpansQry = "DELETE FROM structure_bridge_span "
	                    + "WHERE bridge_detail_id_fk IN (SELECT id FROM structure_bridge_detail WHERE structure_id_fk::text = :structure_id)";
	            paramSource = new BeanPropertySqlParameterSource(obj);
	            namedParamJdbcTemplate.update(deleteBridgeSpansQry, paramSource);

	            // Now safe to delete the parent
	            String deleteBridgeDetailQry = "DELETE FROM structure_bridge_detail WHERE structure_id_fk::text = :structure_id";
	            paramSource = new BeanPropertySqlParameterSource(obj);
	            namedParamJdbcTemplate.update(deleteBridgeDetailQry, paramSource);

	            Long bridgeDetailId = null;

	            if (!StringUtils.isEmpty(obj.getBridge_type())) {

	                String insertBridgeDetailQry = "INSERT INTO structure_bridge_detail "
	                        + "(structure_id_fk, bridge_type, no_of_piers,railway_block_required) VALUES (?, ?, ?,?)";

	                GeneratedKeyHolder bridgeDetailKeyHolder = new GeneratedKeyHolder();
	                final Structure objRef = obj; // for use inside the lambda below

	                jdbcTemplate.update(connection -> {
	                    PreparedStatement ps = connection.prepareStatement(insertBridgeDetailQry, new String[]{"id"});
	                    ps.setInt(1, Integer.parseInt(objRef.getStructure_id()));
	                    ps.setString(2, objRef.getBridge_type());
	                    Integer noOfPiers = null;
	                    try {
	                        noOfPiers = !StringUtils.isEmpty(objRef.getBridge_no_of_piers())
	                                ? Integer.valueOf(objRef.getBridge_no_of_piers()) : null;
	                    } catch (NumberFormatException ignored) {
	                    }
	                    if (noOfPiers != null) {
	                        ps.setInt(3, noOfPiers);
	                    } else {
	                        ps.setNull(3, java.sql.Types.INTEGER);
	                    }
	                    ps.setString(4, objRef.getRailway_block_required());
	                    return ps;
	                }, bridgeDetailKeyHolder);

	                bridgeDetailId = bridgeDetailKeyHolder.getKey().longValue();
	            }

	            // ---- Bridge: structure_bridge_pier (child rows) ----
	            if (bridgeDetailId != null
	                    && !StringUtils.isEmpty(obj.getBridge_pier_names())
	                    && obj.getBridge_pier_names().length > 0) {

	                final Long bridgeDetailIdFinal = bridgeDetailId;
	                final String[] pierNames = CommonMethods.replaceEmptyByNullInSringArray(obj.getBridge_pier_names());
	                final String[] pierFoundations = !StringUtils.isEmpty(obj.getBridge_pier_foundations())
	                        ? CommonMethods.replaceEmptyByNullInSringArray(obj.getBridge_pier_foundations()) : new String[0];
	                final String[] pierPiles = !StringUtils.isEmpty(obj.getBridge_pier_piles())
	                        ? CommonMethods.replaceEmptyByNullInSringArray(obj.getBridge_pier_piles()) : new String[0];
	                final String[] pierLifts = !StringUtils.isEmpty(obj.getBridge_pier_lifts())
	                        ? CommonMethods.replaceEmptyByNullInSringArray(obj.getBridge_pier_lifts()) : new String[0];

	                String insertPierQry = "INSERT INTO structure_bridge_pier "
	                        + "(bridge_detail_id_fk, pier_name, foundation_type, piles, lifts, row_order) "
	                        + "VALUES (?, ?, ?, ?, ?, ?)";

	                jdbcTemplate.batchUpdate(insertPierQry, new BatchPreparedStatementSetter() {
	                    @Override
	                    public void setValues(PreparedStatement ps, int i) throws SQLException {
	                        ps.setLong(1, bridgeDetailIdFinal);
	                        ps.setString(2, pierNames[i]);
	                        ps.setString(3, i < pierFoundations.length ? pierFoundations[i] : null);

	                        String pilesStr = i < pierPiles.length ? pierPiles[i] : null;
	                        if (!StringUtils.isEmpty(pilesStr)) {
	                            try {
	                                ps.setInt(4, Integer.parseInt(pilesStr));
	                            } catch (NumberFormatException e) {
	                                ps.setNull(4, java.sql.Types.INTEGER);
	                            }
	                        } else {
	                            ps.setNull(4, java.sql.Types.INTEGER);
	                        }

	                        String liftsStr = i < pierLifts.length ? pierLifts[i] : null;
	                        if (!StringUtils.isEmpty(liftsStr)) {
	                            try {
	                                ps.setInt(5, Integer.parseInt(liftsStr));
	                            } catch (NumberFormatException e) {
	                                ps.setNull(5, java.sql.Types.INTEGER);
	                            }
	                        } else {
	                            ps.setNull(5, java.sql.Types.INTEGER);
	                        }

	                        ps.setInt(6, i); // row_order preserves Abutment1, Abutment2, Pier1...N sequence
	                    }

	                    @Override
	                    public int getBatchSize() {
	                        return pierNames.length;
	                    }
	                });
	            }

	            // ---- Bridge: structure_bridge_span (child rows) ----
	            if (bridgeDetailId != null
	                    && !StringUtils.isEmpty(obj.getBridge_span_labels())
	                    && obj.getBridge_span_labels().length > 0) {

	                final Long bridgeDetailIdFinal2 = bridgeDetailId;
	                final String[] spanLabels = CommonMethods.replaceEmptyByNullInSringArray(obj.getBridge_span_labels());
	                final String[] spanTypes = !StringUtils.isEmpty(obj.getBridge_span_types())
	                        ? CommonMethods.replaceEmptyByNullInSringArray(obj.getBridge_span_types()) : new String[0];
	                final String[] spanGirders = !StringUtils.isEmpty(obj.getBridge_span_girders())
	                        ? CommonMethods.replaceEmptyByNullInSringArray(obj.getBridge_span_girders()) : new String[0];

	                String insertSpanQry = "INSERT INTO structure_bridge_span "
	                        + "(bridge_detail_id_fk, span_label, span_type, girders, row_order) "
	                        + "VALUES (?, ?, ?, ?, ?)";

	                jdbcTemplate.batchUpdate(insertSpanQry, new BatchPreparedStatementSetter() {
	                    @Override
	                    public void setValues(PreparedStatement ps, int i) throws SQLException {
	                        ps.setLong(1, bridgeDetailIdFinal2);
	                        ps.setString(2, spanLabels[i]);
	                        ps.setString(3, i < spanTypes.length ? spanTypes[i] : null);

	                        String girdersStr = i < spanGirders.length ? spanGirders[i] : null;
	                        if (!StringUtils.isEmpty(girdersStr)) {
	                            try {
	                                ps.setInt(4, Integer.parseInt(girdersStr));
	                            } catch (NumberFormatException e) {
	                                ps.setNull(4, java.sql.Types.INTEGER);
	                            }
	                        } else {
	                            ps.setNull(4, java.sql.Types.INTEGER);
	                        }

	                        ps.setInt(5, i); // row_order preserves A1-P1, P1-P2, ... left-to-right sequence
	                    }

	                    @Override
	                    public int getBatchSize() {
	                        return spanLabels.length;
	                    }
	                });
	            }
	            /********************************************************************************/

	            FormHistory formHistory = new FormHistory();
	            formHistory.setCreated_by_user_id_fk(obj.getUser_id());
	            formHistory.setUser(obj.getDesignation() + " - " + obj.getUser_name());
	            formHistory.setModule_name_fk("Works");
	            formHistory.setForm_name("Update Structure Form");
	            formHistory.setForm_action_type("Update");
	            formHistory.setForm_details("Structure for " + obj.getProject_id_fk() + " Updated");
	            formHistory.setProject_id_fk(obj.getProject_id_fk());
	            //formHistory.setContract(obj.getContract_id_fk());

	            boolean history_flag = formsHistoryDao.saveFormHistory(formHistory);
	            /********************************************************************************/
	        }
	        transactionManager.commit(status);
	    } catch (Exception e) {
	        transactionManager.rollback(status);
	        e.printStackTrace();
	        throw new Exception(e);
	    }
	    return flag;
	}


	    private static final Map<String, String> STRUCTURE_TYPE_KEY_MAP = Map.of(
	        "Formation", "formation",
	        "Track Work", "trackwork",
	        "Station Works", "station_work",
	        "Electrification", "electrification",
	        "Electrical Facilities", "electrical_facility"
	    );

	    @Override
	    public List<Structure> getTypeDetailsListForStructureForm(Structure obj) throws Exception {
	        List<Structure> typeDetailsList = new ArrayList<>();
	        try {
	            if (StringUtils.isEmpty(obj) || StringUtils.isEmpty(obj.getStructure_id())) {
	                return typeDetailsList;
	            }

	            String typeQry = "select st.structure_type as type_name from structure s "
	                    + "left join structure_type st on st.structure_type = s.structure_type_fk "
	                    + "where s.structure_id::text = ? ";

	            String structureTypeName = null;
	            try {
	                structureTypeName = jdbcTemplate.queryForObject(
	                    typeQry, new Object[]{obj.getStructure_id()}, String.class
	                );
	            } catch (Exception ignore) {
	                // no matching structure/type row - leave null
	            }

	            String typeKey = (structureTypeName != null)
	                ? STRUCTURE_TYPE_KEY_MAP.get(structureTypeName)
	                : null;

	            if (typeKey == null) {
	                return typeDetailsList; // unmapped type (e.g. bridge) - empty
	            }

	            typeDetailsList = fetchTypeDetailsList(obj.getStructure_id(), typeKey);

	        } catch (Exception e) {
	            e.printStackTrace();
	            throw new Exception(e);
	        }
	        return typeDetailsList;
	    }

	    private List<Structure> fetchTypeDetailsList(String structureId, String typeKey) {
	        String qry;
	        switch (typeKey) {
	            case "formation":
	                qry = "select formation_detail_id as id, structure_id_fk, from_chainage, to_chainage, "
	                    + "activity_fk, side_slope from structure_formation_detail where structure_id_fk::text = ?";
	                break;
	            case "trackwork":
	                qry = "select trackwork_detail_id as id, structure_id_fk, from_chainage, to_chainage, "
	                    + "length_tkm from structure_trackwork_detail where structure_id_fk::text = ?";
	                break;
	            case "station_work":
	                qry = "select station_detail_id as id, structure_id_fk, component_fk, RTRIM(available_flag) AS available_flag, "
	                    + "description from structure_station_work_detail where structure_id_fk::text = ?";
	                break;
	            case "electrification":
	                qry = "select electrification_detail_id as id, structure_id_fk, mast_number, chainage "
	                    + "from structure_electrification_detail where structure_id_fk::text = ?";
	                break;
	            case "electrical_facility":
	                qry = "select facility_detail_id as id, structure_id_fk, building_type_fk, number, chainage "
	                    + "from structure_electrical_facility_detail where structure_id_fk::text = ?";
	                break;
	            default:
	                return new ArrayList<>();
	        }
	        return jdbcTemplate.query(qry, new Object[]{structureId}, new BeanPropertyRowMapper<Structure>(Structure.class));
	    }

}