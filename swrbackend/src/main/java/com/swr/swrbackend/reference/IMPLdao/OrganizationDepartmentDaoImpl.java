package com.swr.swrbackend.reference.IMPLdao;

import java.util.List;
import java.util.regex.Pattern;
import javax.sql.DataSource;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.BeanPropertyRowMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.namedparam.BeanPropertySqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;

import com.swr.swrbackend.reference.Idao.OrganizationDepartmentDao;
import com.swr.swrbackend.reference.model.TrainingType;

import org.springframework.jdbc.support.GeneratedKeyHolder;


import java.sql.PreparedStatement;
import java.sql.Statement;

@Repository
public class OrganizationDepartmentDaoImpl implements OrganizationDepartmentDao {
	@Autowired
	DataSource dataSource;

	@Autowired
	JdbcTemplate jdbcTemplate ;

	@Override
	public TrainingType getOrganizationDepartmentDetails(TrainingType obj) throws Exception {
		// TODO Auto-generated method stub
		return null;
	}

	@Override
	public TrainingType getDrawingTypeDetails(TrainingType obj) throws Exception {
		// TODO Auto-generated method stub
		return null;
	}

	@Override
	public TrainingType getApprovalAuthorityList(TrainingType obj) throws Exception {

	    String sql = "SELECT approval_authority FROM approval_authority ORDER BY approval_authority";

	    List<TrainingType> list = jdbcTemplate.query(
	            sql,
	            new BeanPropertyRowMapper<>(TrainingType.class));

	    obj.setApprovalAuthorityList(list);

	    return obj;
	}

	@Override
	public TrainingType getDepartmentList(TrainingType obj) throws Exception {

	    String sql = "SELECT department, department_name FROM department ORDER BY department_name";

	    List<TrainingType> deptList = jdbcTemplate.query(
	            sql,
	            new BeanPropertyRowMapper<>(TrainingType.class));

	    obj.setDepartmentList(deptList);

	    return obj;
	}

	@Override
	public void saveOrganizationDepartment(TrainingType obj) throws Exception {
	    String sql =
	            "INSERT INTO organization_department_mapping " +
	            "(approval_authority, department, created_date) " +
	            "VALUES (?, ?, CURRENT_TIMESTAMP)";

	    jdbcTemplate.update(
	            sql,
	            obj.getApproval_authority(),
	            obj.getDepartment());

//	    System.out.println("Rows Inserted = " + rows);
	}

	@Override
	public List<TrainingType> getOrganizationDepartmentMappingList() throws Exception {

	    String sql =
	            "SELECT approval_authority, " +
	            "department, " +
	            "created_date, " +
	            "modified_date " +
	            "FROM organization_department_mapping " +
	            "ORDER BY approval_authority, department";

	    return jdbcTemplate.query(
	            sql,
	            new BeanPropertyRowMapper<>(TrainingType.class));
	}

	@Override
	public int checkOrganizationDepartmentExists(TrainingType obj) throws Exception {

	    String sql =
	        "SELECT COUNT(*) " +
	        "FROM organization_department_mapping " +
	        "WHERE approval_authority = ? " +
	        "AND department = ?";

	    return jdbcTemplate.queryForObject(
	            sql,
	            Integer.class,
	            obj.getApproval_authority(),
	            obj.getDepartment());
	}
	
	@Override
	public void updateOrganizationDepartmentMapping(TrainingType obj) throws Exception {
	 
	    String sql =
	        "UPDATE organization_department_mapping " +
	        "SET approval_authority = ?, department = ?, modified_date = CURRENT_TIMESTAMP " +
	        "WHERE approval_authority = ? AND department = ?";
	 
	    jdbcTemplate.update(
	        sql,
	        obj.getApproval_authority(),
	        obj.getDepartment(),
	        obj.getOld_approval_authority(),
	        obj.getOld_department());
	}
	 
	@Override
	public void deleteOrganizationDepartmentMapping(TrainingType obj) throws Exception {
	 
	    String sql =
	        "DELETE FROM organization_department_mapping " +
	        "WHERE approval_authority = ? AND department = ?";
	 
	    jdbcTemplate.update(
	        sql,
	        obj.getApproval_authority(),
	        obj.getDepartment());
	}
}