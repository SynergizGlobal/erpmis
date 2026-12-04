package com.er.erbackend.repo;

import com.er.erbackend.DTO.Contract;
import com.er.erbackend.DTO.ExecutionProgress;
import com.er.erbackend.DTO.StripChart;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.BeanPropertyRowMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.Arrays;
import java.util.List;

@Repository
public class ExecutionRepository implements IExecutionRepository {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Override
    public List<ExecutionProgress> getExecutionProgress(String projectId) {

        String sql =
            "SELECT " +
            "project_id, project, projectFromKm, projectToKm, projectSection, " +
            "contract_id, contract_short_name, contract_status, contract, contractor, " +
            "structureType, subStructure, fromKm, toKm, progress, barColor, barLabel, progress_date, status " +
            "FROM vw_project_overview_logic_new WHERE 1=1 ";

        Object[] params = new Object[]{};
        if (projectId != null && !projectId.isEmpty()) {
            sql += " AND project_id = ? ";
            params = new Object[]{projectId};
        }

        sql +=
            " ORDER BY CASE " +
            " WHEN structureType = 'Land Acquisition - Core' THEN 1 " +
            " WHEN structureType = 'Land Acquisition - Non Core' THEN 2 " +
            " WHEN structureType = 'Utility Shifting - Contractor' THEN 3 " +
            " WHEN structureType = 'Earthwork' THEN 4 " +
            " WHEN structureType = 'Blanketing' THEN 5 " +
            " WHEN structureType = 'Major Bridge' THEN 6 " +
            " WHEN structureType = 'Minor Bridge' THEN 7 " +
            " WHEN structureType = 'Important Bridges' THEN 8 " +
            " WHEN structureType = 'Viaduct' THEN 9 " +
            " WHEN structureType = 'Flyover' THEN 10 " +
            " WHEN structureType = 'ROB' THEN 11 " +
            " WHEN structureType = 'RUB' THEN 12 " +
            " WHEN structureType = 'Pipe Culverts' THEN 13 " +
            " WHEN structureType = 'Tunnel' THEN 14 " +
            " WHEN structureType = 'Station Work' THEN 15 " +
            " WHEN structureType = 'Railway Yard' THEN 16 " +
            " WHEN structureType = 'Track work' THEN 17 " +
            " WHEN structureType = 'OHE - Electrification' THEN 18 " +
            " WHEN structureType = 'OHE - Electrical Utilities' THEN 19 " +
            " WHEN structureType = 'Signalling - Cabling' THEN 20 " +
            " WHEN structureType = 'Signalling - Wayside' THEN 21 " +
            " WHEN structureType = 'Telecom - Cabling' THEN 22 " +
            " WHEN structureType = 'Telecom - Wayside' THEN 23 " +
            " ELSE 999 END, subStructure, fromKm";

        return jdbcTemplate.query(sql, params, (rs, rowNum) -> new ExecutionProgress(
            rs.getString("project"),
            rs.getDouble("projectFromKm"),
            rs.getDouble("projectToKm"),
            rs.getString("contract"),
            rs.getString("contract_id"),
            rs.getString("contract_short_name"),
            rs.getString("contractor"),
            rs.getString("subStructure"),
            rs.getDouble("fromKm"),
            rs.getDouble("toKm"),
            rs.getString("status"),
            rs.getObject("progress") != null ? rs.getDouble("progress") * 100 : 0,
            rs.getString("barColor"),
            rs.getString("barLabel"),
            rs.getString("structureType"),
            rs.getString("progress_date"),
            rs.getString("contract_short_name"),
            rs.getString("projectSection")
        ));
    }


    @Override
    public String getProjectName(String projectId) {
        String sql = "SELECT project_name FROM project WHERE project_id = ?";
        try {
            return jdbcTemplate.queryForObject(sql, new Object[]{projectId}, String.class);
        } catch (Exception e) {
            e.printStackTrace();
            return null;
        }
    }

    @Override
    public String getContractName(String contractId) {
        String sql = "SELECT contract_short_name as contract_name FROM contract WHERE contract_id = ?";
        try {
            return jdbcTemplate.queryForObject(sql, new Object[]{contractId}, String.class);
        } catch (Exception e) {
            e.printStackTrace();
            return null;
        }
    }


	@Override
	public List<ExecutionProgress> getContractsList(String projectId) throws Exception {
		List<ExecutionProgress> objsList = null;
		String sql = "SELECT contract_short_name as contract_name,contract_id FROM contract WHERE project_id_fk = ?";
        try {
			objsList = jdbcTemplate.query( sql,new Object[]{projectId}, new BeanPropertyRowMapper<ExecutionProgress>(ExecutionProgress.class));
			
		}catch(Exception e){ 
			throw new Exception(e);
		}
		return objsList;
	}


	@Override
	public String getContractorName(String contractId) {
        String sql = "select contractor_name from contract c left join contractor c1 on c1.contractor_id=c.contractor_id_fk WHERE c.contract_id = ?";
        try {
            return jdbcTemplate.queryForObject(sql, new Object[]{contractId}, String.class);
        } catch (Exception e) {
            e.printStackTrace();
            return null;
        }
	}


	@Override
	public List<StripChart> getSitePhotosDisplay(String projectId) {

		  String sql = "SELECT * FROM dbo.fn_site_photos_display(?)";

	    return jdbcTemplate.query(
	            sql,
	            new Object[]{projectId},
	            (rs, rowNum) -> {

	            	StripChart obj = new StripChart();
	            	
	            	obj.setCreated_date(
	                        rs.getString("created_date"));

	                obj.setSection(
	                        rs.getString("section"));

	                obj.setStructure_type(
	                        rs.getString("structure_type"));

	                obj.setStructure(
	                        rs.getString("structure"));

	                obj.setStrip_chart_component(rs.getString("component_fk"));

	                obj.setStrip_chart_component_id(
	                        rs.getString("component_id_fk"));

	                obj.setPhotos_count(
	                        rs.getInt("photos_count"));
	                
	                obj.setActivity_name(
	                        rs.getString("activity_name"));

	                obj.setRfi_description(
	                        rs.getString("rfi_description"));	                

	                String photos =
	                        rs.getString("photos");

	                if (photos != null && !photos.trim().isEmpty()) {

	                    List<String> imageList = Arrays.stream(photos.split(","))
	                            .map(String::trim)
	                            .filter(p -> !p.isEmpty())
	                            .toList();

	                    obj.setPhotos(imageList);
	                }

	                return obj;
	            }
	    );
	}

}
