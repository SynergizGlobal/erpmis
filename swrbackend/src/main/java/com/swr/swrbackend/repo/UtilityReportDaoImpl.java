package com.swr.swrbackend.repo;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import javax.sql.DataSource;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.BeanPropertyRowMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import org.springframework.util.StringUtils;

import com.swr.swrbackend.DTO.UtilityShifting;
@Repository
public class UtilityReportDaoImpl implements UtilityReportDao{
	@Autowired
	DataSource dataSource;
	
	@Autowired
	JdbcTemplate jdbcTemplate ;

	@Override
	public List<UtilityShifting> getExecutionAgencyListInutilityReport(UtilityShifting obj) throws Exception {
		List<UtilityShifting> objsList = null;
		try {
			String qry = "SELECT execution_agency_fk from utility_shifting us " + 
					"left join project p on us.project_id_fk = p.project_id " + 
					"where us.execution_agency_fk is not null and us.execution_agency_fk <> '' ";
			
			int arrSize = 0;
			
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getExecution_agency_fk())) {
				qry = qry + " and execution_agency_fk = ?";
				arrSize++;
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				qry = qry + " and us.project_id_fk = ?";
				arrSize++;
			}
			
			qry = qry + " GROUP BY execution_agency_fk";
			Object[] pValues = new Object[arrSize];
			int i = 0;
			
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getExecution_agency_fk())) {
				pValues[i++] = obj.getExecution_agency_fk();
			}	

			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				pValues[i++] = obj.getProject_id_fk();
			}
		
			objsList = jdbcTemplate.query( qry,pValues, new BeanPropertyRowMapper<UtilityShifting>(UtilityShifting.class));
		}catch(Exception e){ 
			throw new Exception(e);
		}
		return objsList;
	}

	@Override
	public List<UtilityShifting> getProjectsFilterListInutilityReport(UtilityShifting obj) throws Exception {
		List<UtilityShifting> objsList = null;
		try {
			String qry = "SELECT project_id as project_id_fk,project_name from utility_shifting us " + 
					"left join project p on us.project_id_fk = p.project_id " + 
					"where us.project_id_fk is not null and us.project_id_fk <> '' ";
			
			int arrSize = 0;
			
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getExecution_agency_fk())) {
				qry = qry + " and execution_agency_fk = ?";
				arrSize++;
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				qry = qry + " and us.project_id_fk = ?";
				arrSize++;
			}
			
			qry = qry + " GROUP BY project_id,project_name";
			Object[] pValues = new Object[arrSize];
			int i = 0;
			
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getExecution_agency_fk())) {
				pValues[i++] = obj.getExecution_agency_fk();
			}	

			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				pValues[i++] = obj.getProject_id_fk();
			}
		
			objsList = jdbcTemplate.query( qry,pValues, new BeanPropertyRowMapper<UtilityShifting>(UtilityShifting.class));
		}catch(Exception e){ 
			throw new Exception(e);
		}
		return objsList;
	}

	@Override
	public List<UtilityShifting> getWorksFilterListInutilityReport(UtilityShifting obj) throws Exception {
		List<UtilityShifting> objsList = null;
		try {
			String qry = "SELECT work_id_fk,work_short_name from utility_shifting us " + 
					"left join work w on us.work_id_fk = w.work_id " + 
					"left join project p on us.project_id_fk = p.project_id " + 
					"where us.execution_agency_fk is not null and us.execution_agency_fk <> '' ";
			
			int arrSize = 0;
			
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getExecution_agency_fk())) {
				qry = qry + " and execution_agency_fk = ?";
				arrSize++;
			}

			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				qry = qry + " and us.project_id_fk = ?";
				arrSize++;
			}
			
			qry = qry + " GROUP BY work_id_fk,work_short_name";
			Object[] pValues = new Object[arrSize];
			int i = 0;
			
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getExecution_agency_fk())) {
				pValues[i++] = obj.getExecution_agency_fk();
			}	

			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				pValues[i++] = obj.getProject_id_fk();
			}
		
			objsList = jdbcTemplate.query( qry,pValues, new BeanPropertyRowMapper<UtilityShifting>(UtilityShifting.class));
		}catch(Exception e){ 
			throw new Exception(e);
		}
		return objsList;
	}

	@Override
	public UtilityShifting getUtilityShiftingData(UtilityShifting obj) throws Exception {
		List<UtilityShifting> objsList = null;
		try {
			String qry =
				    "SELECT p.project_name, " +
				    "u.project_id_fk, " +
				    "COUNT(*) AS utilities, " +
				    "u.execution_agency_fk, " +
				    "SUM(CASE WHEN u.shifting_status_fk = 'Completed' THEN 1 ELSE 0 END) AS remaining, " +
				    "(COUNT(*) - SUM(CASE WHEN u.shifting_status_fk = 'Completed' THEN 1 ELSE 0 END)) AS balance " +
				    "FROM utility_shifting u " +
				    "LEFT JOIN project p ON u.project_id_fk = p.project_id " +
				    "WHERE u.execution_agency_fk IS NOT NULL " +
				    "AND u.execution_agency_fk <> '' ";
			int arrSize = 0;

			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getExecution_agency_fk())) {
				qry = qry + " and execution_agency_fk = ?";
				arrSize++;
			}

			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				qry = qry + " and u.project_id_fk = ?";
				arrSize++;
			}
			
			qry = qry + " group by project_name,project_id_fk,execution_agency_fk";
			Object[] pValues = new Object[arrSize];
			int i = 0;
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getExecution_agency_fk())) {
				pValues[i++] = obj.getExecution_agency_fk();
			}	

			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				pValues[i++] = obj.getProject_id_fk();
			}
			objsList = jdbcTemplate.query( qry,pValues, new BeanPropertyRowMapper<UtilityShifting>(UtilityShifting.class));
			obj.setReport1List(objsList);
			if(objsList.size() > 0) {
					
				/*String qry2 = "SELECT id, utility_shifting_id, work_id_fk,work_short_name, identification, location_name, "
						+ "reference_number, utility_description, utility_type_fk, utility_category_fk, owner_name, execution_agency_fk, "
						+ "contract_id_fk, start_date, scope, completed, shifting_status_fk, shifting_completion_date, "
						+ "impacted_contract_id_fk, requirement_stage_fk, FORMAT(planned_completion_date,'dd-MM-yyyy') as planned_completion_date, unit_fk " + 
						"from utility_shifting u "
						+ "left join work w on u.work_id_fk = w.work_id "
						+ "left join project p on us.project_id_fk = p.project_id "
						+ " where utility_shifting_id is not null and utility_shifting_id <> '' ";*/
				
				String qry2 =
					    "SELECT DISTINCT " +
					    "s.*, " +
					    "p.project_name, " +
					    "c.contract_id, " +
					    "c.contract_name, " +
					    "c.contract_short_name, " +
					    "TO_CHAR(s.identification,'DD-MM-YYYY') AS identification, " +
					    "TO_CHAR(s.start_date,'DD-MM-YYYY') AS start_date, " +
					    "TO_CHAR(s.shifting_completion_date,'DD-MM-YYYY') AS shifting_completion_date, " +
					    "TO_CHAR(s.planned_completion_date,'DD-MM-YYYY') AS planned_completion_date, " +
					    "u.user_name, " +
					    "u.designation, " +

					    "(SELECT s1.progress_date " +
					    " FROM utility_shifting_progress s1 " +
					    " WHERE s1.utility_shifting_id = s.utility_shifting_id " +
					    " ORDER BY s1.progress_date DESC " +
					    " LIMIT 1) AS latest_progress_date, " +

					    "(SELECT s1.progress_of_work " +
					    " FROM utility_shifting_progress s1 " +
					    " WHERE s1.utility_shifting_id = s.utility_shifting_id " +
					    " ORDER BY s1.progress_date DESC " +
					    " LIMIT 1) AS latest_progress_update " +

					    "FROM utility_shifting s " +

					    "LEFT JOIN contract c ON s.impacted_contract_id_fk = c.contract_id " +
					    "LEFT JOIN project p ON s.project_id_fk = p.project_id " +
					    "LEFT JOIN \"user\" u ON s.hod_user_id_fk = u.user_id " +

					    "WHERE s.utility_shifting_id IS NOT NULL " +
					    "AND s.utility_shifting_id <> '' ";
				
				
				int arrSize1 = 0;
				
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getExecution_agency_fk())) {
					qry2 = qry2 + " and execution_agency_fk = ?";
					arrSize1++;
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
					qry2 = qry2 + " and s.project_id_fk = ?";
					arrSize1++;
				}
			
				
				Object[] pValues1 = new Object[arrSize1];
				int j = 0;
				
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getExecution_agency_fk())) {
					pValues1[j++] = obj.getExecution_agency_fk();
				}	

				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
					pValues1[j++] = obj.getProject_id_fk();
				}
				
				List<UtilityShifting>  objsList1 = jdbcTemplate.query( qry2,pValues1, new BeanPropertyRowMapper<UtilityShifting>(UtilityShifting.class));
				obj.setReport2List(objsList1);
			}
		}catch(Exception e){ 
			throw new Exception(e);
		}
		return obj;
	}

	@Override
	public Map<String, List<UtilityShifting>> getUtilityShiftingReportData(UtilityShifting obj) throws Exception {

	    Map<String, List<UtilityShifting>> data = new HashMap<>();

	    try {

	    	String qry2 =
	    		    "SELECT DISTINCT us.*, " +
	    		    "COALESCE(p.project_name, " +
	    		    "    (SELECT project_name FROM project WHERE project_id = us.project_id_fk LIMIT 1)) AS project_name, " +
	    		    "c.contract_short_name, " +

	    		    "TO_CHAR(us.identification,'DD-MM-YYYY') AS identification, " +
	    		    "TO_CHAR(us.start_date,'DD-MM-YYYY') AS start_date, " +
	    		    "TO_CHAR(us.shifting_completion_date,'DD-MM-YYYY') AS shifting_completion_date, " +
	    		    "TO_CHAR(us.planned_completion_date,'DD-MM-YYYY') AS planned_completion_date, " +

	    		    "u.user_name, " +
	    		    "u.designation, " +

	    		    "(SELECT s1.progress_date " +
	    		    " FROM utility_shifting_progress s1 " +
	    		    " WHERE s1.utility_shifting_id = us.utility_shifting_id " +
	    		    " ORDER BY s1.progress_date DESC " +
	    		    " LIMIT 1) AS latest_progress_date, " +

	    		    "(SELECT s1.progress_of_work " +
	    		    " FROM utility_shifting_progress s1 " +
	    		    " WHERE s1.utility_shifting_id = us.utility_shifting_id " +
	    		    " ORDER BY s1.progress_date DESC " +
	    		    " LIMIT 1) AS latest_progress_update " +

	    		    "FROM utility_shifting us " +
	    		    "LEFT JOIN contract c ON us.impacted_contract_id_fk = c.contract_id " +
	    		    "LEFT JOIN project p ON us.project_id_fk = p.project_id " +
	    		    "LEFT JOIN utility_shifting_executives usex ON us.project_id_fk = usex.project_id_fk " +
	    		    "LEFT JOIN \"user\" u ON us.hod_user_id_fk = u.user_id " +
	    		    "WHERE us.utility_shifting_id IS NOT NULL ";

	        List<Object> params = new ArrayList<>();

	        if (!StringUtils.isEmpty(obj.getExecution_agency_fk())) {
	            qry2 += " AND us.execution_agency_fk = ? ";
	            params.add(obj.getExecution_agency_fk());
	        }

	        if (!StringUtils.isEmpty(obj.getProject_id_fk())) {
	            qry2 += " AND us.project_id_fk = ? ";
	            params.add(obj.getProject_id_fk());
	        }

	        if (!StringUtils.isEmpty(obj.getHod_user_id_fk())) {
	            qry2 += " AND us.hod_user_id_fk = ? ";
	            params.add(obj.getHod_user_id_fk());
	        }

	        if (!StringUtils.isEmpty(obj.getImpacted_contract_id_fk())) {
	            qry2 += " AND us.impacted_contract_id_fk = ? ";
	            params.add(obj.getImpacted_contract_id_fk());
	        }

	        List<UtilityShifting> usList = jdbcTemplate.query(
	                qry2,
	                params.toArray(),
	                new BeanPropertyRowMapper<>(UtilityShifting.class)
	        );

	        data.put("UtilityReport", usList);

	    } catch (Exception e) {
	        throw new Exception(e);
	    }

	    return data;
	}


}
