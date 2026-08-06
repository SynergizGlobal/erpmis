package com.swr.swrbackend.repo;

import java.util.List;

import javax.sql.DataSource;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.BeanPropertyRowMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import org.springframework.util.StringUtils;

import com.swr.swrbackend.DTO.LandAcquisition;
import com.swr.swrbackend.common.CommonConstants;

@Repository
public class LandAcquisitionReportRepository implements ILandAcquisitionReportRepository{

	@Autowired
	DataSource dataSource;
	
	@Autowired
	JdbcTemplate jdbcTemplate ;

	@Override
	public List<LandAcquisition> getProjectsFilterListInLandReport(LandAcquisition obj) throws Exception {
		List<LandAcquisition> objsList = null;
		try {
			String qry = "SELECT project_id,project_name from la_land_identification la " +
					"left join land_executives le on la.project_id_fk = le.project_id_fk  "+
					"left join project p on la.project_id_fk = p.project_id " + 
					"where la.project_id_fk is not null and la.project_id_fk <> '' ";
			
			int arrSize = 0;
			
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getCategory_fk())) {
				qry = qry + " and category_fk = ?";
				arrSize++;
			}

			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				qry = qry + " and la.project_id_fk = ?";
				arrSize++;
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getLa_sub_category_fk())) {
				qry = qry + " and la_sub_category_fk = ?";
				arrSize++;
			}
			boolean isAdminOrManagement = "IT Admin".equalsIgnoreCase(obj.getUser_role_code())
			        || "Management".equalsIgnoreCase(obj.getUser_type_fk())
			        || "HOD".equalsIgnoreCase(obj.getUser_type_fk());
			
			if(!StringUtils.isEmpty(obj) && !isAdminOrManagement) {
			    qry = qry + " and le.executive_user_id_fk = ? ";
			    arrSize++;
			}			
			
			qry = qry + " GROUP BY project_id,project_name order by project_id,project_name ";
			Object[] pValues = new Object[arrSize];
			int i = 0;
			
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getCategory_fk())) {
				pValues[i++] = obj.getCategory_fk();
			}	

			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				pValues[i++] = obj.getProject_id_fk();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getLa_sub_category_fk())) {
				pValues[i++] = obj.getLa_sub_category_fk();
			}
			if(!StringUtils.isEmpty(obj) && !isAdminOrManagement) {
			    pValues[i++] = obj.getUser_id();
			}			
			objsList = jdbcTemplate.query( qry,pValues, new BeanPropertyRowMapper<LandAcquisition>(LandAcquisition.class));
		}catch(Exception e){ 
			throw new Exception(e);
		}
		return objsList;
	}

	@Override
	public List<LandAcquisition> getTypeOfLandListInLandReport(LandAcquisition obj) throws Exception {
		List<LandAcquisition> objsList = null;
		try {
			String qry = "SELECT category_fk from la_land_identification la " + 
					"left join land_executives le on la.project_id_fk = le.project_id_fk  "+
					"left join project p on la.project_id_fk = p.project_id " + 
					"where category_fk is not null and category_fk <> '' ";
			
			int arrSize = 0;
			
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getCategory_fk())) {
				qry = qry + " and category_fk = ?";
				arrSize++;
			}

			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				qry = qry + " and la.project_id_fk = ?";
				arrSize++;
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getLa_sub_category_fk())) {
				qry = qry + " and la_sub_category_fk = ?";
				arrSize++;
			}
			boolean isAdminOrManagement = "IT Admin".equalsIgnoreCase(obj.getUser_role_code())
			        || "Management".equalsIgnoreCase(obj.getUser_type_fk())
			        || "HOD".equalsIgnoreCase(obj.getUser_type_fk());

			if(!StringUtils.isEmpty(obj) && !isAdminOrManagement) {
			    qry = qry + " and le.executive_user_id_fk = ? ";
			    arrSize++;
			}			
			
			qry = qry + " GROUP BY category_fk order by category_fk";
			Object[] pValues = new Object[arrSize];
			int i = 0;
			
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getCategory_fk())) {
				pValues[i++] = obj.getCategory_fk();
			}	

			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				pValues[i++] = obj.getProject_id_fk();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getLa_sub_category_fk())) {
				pValues[i++] = obj.getLa_sub_category_fk();
			}
			if(!StringUtils.isEmpty(obj) && !isAdminOrManagement) {
			    pValues[i++] = obj.getUser_id();
			}			
			objsList = jdbcTemplate.query( qry,pValues, new BeanPropertyRowMapper<LandAcquisition>(LandAcquisition.class));
		}catch(Exception e){ 
			throw new Exception(e);
		}
		return objsList;
	}

	@Override
	public List<LandAcquisition> getSubCategoryOfLandFilterListInLandReport(LandAcquisition obj) throws Exception {
		List<LandAcquisition> objsList = null;
		try {
			String qry = "SELECT la_sub_category_fk,la_sub_category from la_land_identification la " + 
					"left join land_executives le on la.project_id_fk = le.project_id_fk  "+
					"left join project p on la.project_id_fk = p.project_id " + 
					"left join la_sub_category sc on la.la_sub_category_fk = sc.id " + 
					"where la_sub_category is not null and la_sub_category <> '' ";
			
			int arrSize = 0;
			
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getCategory_fk())) {
				qry = qry + " and category_fk = ?";
				arrSize++;
			}

			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				qry = qry + " and la.project_id_fk = ?";
				arrSize++;
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getLa_sub_category_fk())) {
				qry = qry + " and la_sub_category_fk = ?";
				arrSize++;
			}
			boolean isAdminOrManagement = "IT Admin".equalsIgnoreCase(obj.getUser_role_code())
			        || "Management".equalsIgnoreCase(obj.getUser_type_fk())
			        || "HOD".equalsIgnoreCase(obj.getUser_type_fk());

			if(!StringUtils.isEmpty(obj) && !isAdminOrManagement) {
			    qry = qry + " and le.executive_user_id_fk = ? ";
			    arrSize++;
			}				
			
			qry = qry + " GROUP BY la_sub_category_fk,la_sub_category order by la_sub_category_fk";
			Object[] pValues = new Object[arrSize];
			int i = 0;
			
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getCategory_fk())) {
				pValues[i++] = obj.getCategory_fk();
			}	

			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				pValues[i++] = obj.getProject_id_fk();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getLa_sub_category_fk())) {
				pValues[i++] = obj.getLa_sub_category_fk();
			}
			if(!StringUtils.isEmpty(obj) && !isAdminOrManagement) {
			    pValues[i++] = obj.getUser_id();
			}			
			objsList = jdbcTemplate.query( qry,pValues, new BeanPropertyRowMapper<LandAcquisition>(LandAcquisition.class));
		}catch(Exception e){ 
			throw new Exception(e);
		}
		return objsList;
	}

	@Override
	public List<LandAcquisition> getWorksFilterListInLandReport(LandAcquisition obj) throws Exception {
		List<LandAcquisition> objsList = null;
		try {
			String qry = "SELECT la.work_id_fk,w.work_short_name from la_land_identification la " + 
					"left join land_executives le on la.project_id_fk = le.project_id_fk  "+
					"left join project p on la.project_id_fk = p.project_id " + 
					"where la.work_id_fk is not null and la.work_id_fk <> '' ";
			
			int arrSize = 0;
			
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getCategory_fk())) {
				qry = qry + " and category_fk = ?";
				arrSize++;
			}

			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				qry = qry + " and la.project_id_fk = ?";
				arrSize++;
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getLa_sub_category_fk())) {
				qry = qry + " and la_sub_category_fk = ?";
				arrSize++;
			}
			boolean isAdminOrManagement = "IT Admin".equalsIgnoreCase(obj.getUser_role_code())
			        || "Management".equalsIgnoreCase(obj.getUser_type_fk())
			        || "HOD".equalsIgnoreCase(obj.getUser_type_fk());

			if(!StringUtils.isEmpty(obj) && !isAdminOrManagement) {
			    qry = qry + " and le.executive_user_id_fk = ? ";
			    arrSize++;
			}			
			
			qry = qry + " GROUP BY la.work_id_fk,w.work_short_name order by la.work_id_fk ";
			Object[] pValues = new Object[arrSize];
			int i = 0;
			
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getCategory_fk())) {
				pValues[i++] = obj.getCategory_fk();
			}	

			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				pValues[i++] = obj.getProject_id_fk();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getLa_sub_category_fk())) {
				pValues[i++] = obj.getLa_sub_category_fk();
			}
			if(!StringUtils.isEmpty(obj) && !isAdminOrManagement) {
			    pValues[i++] = obj.getUser_id();
			}			
			objsList = jdbcTemplate.query( qry,pValues, new BeanPropertyRowMapper<LandAcquisition>(LandAcquisition.class));
		}catch(Exception e){ 
			throw new Exception(e);
		}
		return objsList;
	}

	@Override
	public LandAcquisition getLandAcquisitionData(LandAcquisition obj) throws Exception {
		List<LandAcquisition> objsList = null;
		try {
			String qry =
				    "SELECT project_id_fk, project_name, category_fk, la_sub_category, " +
				    "SUM(area_to_be_acquired) AS area_to_be_acquired, " +
				    "SUM(area_acquired) AS area_acquired, " +
				    "SUM(balance_area) AS balance_area " +
				    "FROM ( " +
				    "SELECT DISTINCT " +
				    "la.project_id_fk, " +
				    "project_name, " +
				    "category_fk, " +
				    "la_sub_category, " +
				    "CAST(SUM(COALESCE(area_to_be_acquired,0)) AS DECIMAL(10,2)) AS area_to_be_acquired, " +
				    "CAST(SUM(COALESCE(area_acquired,0)) AS DECIMAL(10,2)) AS area_acquired, " +
				    "CAST(SUM(COALESCE(area_to_be_acquired,0)) - SUM(COALESCE(area_acquired,0)) AS DECIMAL(10,2)) AS balance_area " +
				    "FROM la_land_identification la " +
				    "LEFT JOIN project p ON la.project_id_fk = p.project_id " +
				    "LEFT JOIN la_sub_category sc ON la.la_sub_category_fk = sc.id " +
				    "WHERE category_fk IS NOT NULL " +
				    "AND category_fk <> '' ";
			
			int arrSize = 0;
			
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getCategory_fk())) {
				qry = qry + " and category_fk = ?";
				arrSize++;
			}

			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				qry = qry + " and la.project_id_fk = ?";
				arrSize++;
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getLa_sub_category_fk())) {
				qry = qry + " and la_sub_category_fk = CAST(? AS INTEGER)";
				arrSize++;
			}
			qry = qry + " GROUP BY project_id_fk,project_name,category_fk,la_sub_category_fk,la_sub_category) as a group by  project_id_fk,project_name,category_fk,la_sub_category order by category_fk ";
			Object[] pValues = new Object[arrSize];
			int i = 0;
			
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getCategory_fk())) {
				pValues[i++] = obj.getCategory_fk();
			}	

			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
				pValues[i++] = obj.getProject_id_fk();
			}
			if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getLa_sub_category_fk())) {
				pValues[i++] = Integer.parseInt(obj.getLa_sub_category_fk());
				}
			objsList = jdbcTemplate.query( qry,pValues, new BeanPropertyRowMapper<LandAcquisition>(LandAcquisition.class));
			obj.setReport1List(objsList);
			if(objsList.size() > 0) {
					
				String qry2 =
					    "SELECT DISTINCT " +
					    "la.la_id, " +
					    "category_fk, " +
					    "la.project_id_fk, " +
					    "project_name, " +
					    "survey_number, " +
					    "la_sub_category, " +
					    "village, " +
					    "village_id, " +
					    "CAST(COALESCE(area_to_be_acquired,0) AS DECIMAL(10,2)) AS area_to_be_acquired, " +
					    "CAST(COALESCE(area_acquired,0) AS DECIMAL(10,2)) AS area_acquired, " +
					    "CAST(COALESCE(area_to_be_acquired,0) - COALESCE(area_acquired,0) AS DECIMAL(10,2)) AS balance_area, " +
					    "la_land_status_fk, " +

					    "(SELECT string_agg(DISTINCT val, ',') " +
					    " FROM unnest(string_to_array( " +
					    "      COALESCE((SELECT string_agg(title, ',') " +
					    "                FROM issue i " +
					    "                WHERE i.la_id = la.la_id), ''), ',')) AS val " +
					    " WHERE val <> '') AS issue_id, " +

					    "la.section, " +
					    "la.remarks " +

					    "FROM la_land_identification la " +
					    "LEFT JOIN project p ON la.project_id_fk = p.project_id " +
					    "LEFT JOIN la_sub_category sc ON la.la_sub_category_fk = sc.id " +
					    "WHERE category_fk IS NOT NULL " +
					    "AND category_fk <> '' ";
				int arrSize1 = 0;
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getCategory_fk())) {
					qry2 = qry2 + " and category_fk = ?";
					arrSize1++;
				}

				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
					qry2 = qry2 + " and la.project_id_fk = ?";
					arrSize1++;
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getLa_sub_category_fk())) {
					qry2 = qry2 + " and la_sub_category_fk = CAST(? AS INTEGER)";
					arrSize1++;
				}
				//qry = qry + " GROUP BY la.la_id ";
				
				Object[] pValues1 = new Object[arrSize1];
				int j = 0;
				
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getCategory_fk())) {
					pValues1[j++] = obj.getCategory_fk();
				}	

				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getProject_id_fk())) {
					pValues1[j++] = obj.getProject_id_fk();
				}
				if(!StringUtils.isEmpty(obj) && !StringUtils.isEmpty(obj.getLa_sub_category_fk())) {
					pValues1[j++] = Integer.parseInt(obj.getLa_sub_category_fk());
					}
				List<LandAcquisition>  objsList1 = jdbcTemplate.query( qry2,pValues1, new BeanPropertyRowMapper<LandAcquisition>(LandAcquisition.class));
				obj.setReport2List(objsList1);
			}
		}catch(Exception e){ 
			throw new Exception(e);
		}
		return obj;
	}
	
}
