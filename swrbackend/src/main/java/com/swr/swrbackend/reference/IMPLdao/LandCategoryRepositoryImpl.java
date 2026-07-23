package com.swr.swrbackend.reference.IMPLdao;

import java.util.List;

import javax.sql.DataSource;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.BeanPropertyRowMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import com.swr.swrbackend.reference.Idao.LandCategoryRepository;
import com.swr.swrbackend.reference.model.LandAcquisition;

@Repository
public class LandCategoryRepositoryImpl implements LandCategoryRepository {

	@Autowired
	DataSource dataSource;

	@Autowired
	JdbcTemplate jdbcTemplate;

	@Override
	public List<LandAcquisition> getAllCategories() {
		List<LandAcquisition> objsList = null;
		try {
			String qry = "select category as land_Type from land_category order by category asc";
			objsList = jdbcTemplate.query(qry, new BeanPropertyRowMapper<LandAcquisition>(LandAcquisition.class));
		} catch (Exception e) {
			e.printStackTrace();
		}
		return objsList;
	}

	@Override
	public boolean addCategory(String categoryName) {
		boolean flag = false;
		try {
			String insertQry = "INSERT INTO land_category (category) VALUES (?)";
			int count = jdbcTemplate.update(insertQry, categoryName);
			if (count > 0) {
				flag = true;
			}
		} catch (Exception e) {
			e.printStackTrace();
		}
		return flag;
	}

	@Override
	public boolean updateCategory(String oldName, String newName) {
		boolean flag = false;
		try {
			String updateQry = "UPDATE land_category SET category = ? WHERE category = ?";
			int count = jdbcTemplate.update(updateQry, newName, oldName);
			if (count > 0) {
				flag = true;
			}
		} catch (Exception e) {
			e.printStackTrace();
		}
		return flag;
	}

	@Override
	public boolean deleteCategory(String categoryName) {
		boolean flag = false;
		try {
			String deleteQry = "DELETE FROM land_category WHERE category = ?";
			int count = jdbcTemplate.update(deleteQry, categoryName);
			if (count > 0) {
				flag = true;
			}
		} catch (Exception e) {
			e.printStackTrace();
		}
		return flag;
	}

	@Override
	public boolean existsByName(String categoryName) {
		boolean flag = false;
		try {
			String qry = "SELECT COUNT(*) FROM land_category WHERE category = ?";
			Integer count = jdbcTemplate.queryForObject(qry, Integer.class, categoryName);
			if (count != null && count > 0) {
				flag = true;
			}
		} catch (Exception e) {
			e.printStackTrace();
		}
		return flag;
	}
}