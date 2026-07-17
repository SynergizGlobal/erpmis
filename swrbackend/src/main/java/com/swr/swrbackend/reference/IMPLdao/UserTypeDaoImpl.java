package com.swr.swrbackend.reference.IMPLdao;

import java.util.List;

import javax.sql.DataSource;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.BeanPropertyRowMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.namedparam.BeanPropertySqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

import com.swr.swrbackend.reference.Idao.UserTypeDao;
import com.swr.swrbackend.reference.model.TrainingType;

@Repository
public class UserTypeDaoImpl implements UserTypeDao {

	@Autowired
	DataSource dataSource;

	@Autowired
	JdbcTemplate jdbcTemplate;

	@Override
	public TrainingType getUserTypeDetails(TrainingType obj) throws Exception {
		String qry = "SELECT user_type FROM user_type ORDER BY user_type";
		List<TrainingType> list = jdbcTemplate.query(qry, new BeanPropertyRowMapper<>(TrainingType.class));
		obj.setdList(list);
		return obj;
	}

	private List<TrainingType> getTablesList(TrainingType obj) throws Exception {
		List<TrainingType> tablesList = null;
		try {
			String qry = "SELECT " + "tc.table_name AS table_name, " + "kcu.column_name AS column_name, "
					+ "ccu.table_name AS referenced_table_name, " + "ccu.column_name AS referenced_column_name "
					+ "FROM information_schema.table_constraints tc " + "JOIN information_schema.key_column_usage kcu "
					+ "ON tc.constraint_name = kcu.constraint_name " + "AND tc.table_schema = kcu.table_schema "
					+ "JOIN information_schema.constraint_column_usage ccu "
					+ "ON tc.constraint_name = ccu.constraint_name " + "AND tc.table_schema = ccu.table_schema "
					+ "WHERE tc.constraint_type='FOREIGN KEY' " + "AND ccu.table_name='user_type'";

			tablesList = jdbcTemplate.query(qry, new BeanPropertyRowMapper<TrainingType>(TrainingType.class));
		} catch (Exception e) {
			e.printStackTrace();
			throw new Exception(e);
		}
		return tablesList;
	}

	private List<TrainingType> getDataDetails(TrainingType obj) throws Exception {
		List<TrainingType> list = null;
		try {

			String qry = "SELECT " + "tc.table_name AS table_name, " + "kcu.column_name AS column_name, "
					+ "ccu.table_name AS referenced_table_name, " + "ccu.column_name AS referenced_column_name "
					+ "FROM information_schema.table_constraints tc " + "JOIN information_schema.key_column_usage kcu "
					+ "ON tc.constraint_name = kcu.constraint_name " + "AND tc.table_schema = kcu.table_schema "
					+ "JOIN information_schema.constraint_column_usage ccu "
					+ "ON tc.constraint_name = ccu.constraint_name " + "AND tc.table_schema = ccu.table_schema "
					+ "WHERE tc.constraint_type='FOREIGN KEY' " + "AND ccu.table_name='user_type'";

			list = jdbcTemplate.query(qry, new BeanPropertyRowMapper<TrainingType>(TrainingType.class));
		} catch (Exception e) {
			e.printStackTrace();
			throw new Exception(e);
		}
		return list;
	}

	@Override
	public boolean addUserType(TrainingType obj) throws Exception {
		boolean flag = false;
		try {
			NamedParameterJdbcTemplate namedParamJdbcTemplate = new NamedParameterJdbcTemplate(dataSource);
			String insertQry = "INSERT INTO user_type" + "( user_type) VALUES (:user_type)";

			BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(obj);
			int count = namedParamJdbcTemplate.update(insertQry, paramSource);
			if (count > 0) {
				flag = true;
			}
		} catch (Exception e) {
			e.printStackTrace();
			throw new Exception(e);
		}
		return flag;
	}

	@Override
	public boolean updateUserType(TrainingType obj) throws Exception {
		boolean flag = false;
		int count = 0;
		try {
			NamedParameterJdbcTemplate namedParamJdbcTemplate = new NamedParameterJdbcTemplate(dataSource);
			List<TrainingType> tablesList = getTablesList(obj);
			List<TrainingType> list = getDataDetails(obj);
			obj.setdList(list);

//			String disableQry = "Alter Table user_type NOCHECK Constraint All ";
			BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(obj);
//			namedParamJdbcTemplate.update(disableQry, paramSource);	

//			String  updatereferenceTableQry = "UPDATE user_type SET user_type= :value_new WHERE user_type= :value_old " ;
//			paramSource = new BeanPropertySqlParameterSource(obj);		 
//			count = namedParamJdbcTemplate.update(updatereferenceTableQry, paramSource);	
//			
			for (TrainingType bObj : obj.getdList()) {

				String updateTableQry = "UPDATE \"" + bObj.getTable_name() + "\" " + "SET \"" + bObj.getColumn_name()
						+ "\" = :value_new " + "WHERE \"" + bObj.getColumn_name() + "\" = :value_old";
				namedParamJdbcTemplate.update(updateTableQry, new BeanPropertySqlParameterSource(obj));
			}

			String updateReferenceQry = "UPDATE user_type " + "SET user_type = :value_new "
					+ "WHERE user_type = :value_old";

			count = namedParamJdbcTemplate.update(updateReferenceQry, new BeanPropertySqlParameterSource(obj));
//			String  enableQry =	"Alter Table user_type CHECK Constraint All";
			paramSource = new BeanPropertySqlParameterSource(obj);
//			namedParamJdbcTemplate.update(enableQry, paramSource);
			if (count > 0) {
				flag = true;
			}
		} catch (Exception e) {
			e.printStackTrace();
			throw new Exception(e);
		}
		return flag;
	}

	@Override
	public boolean deleteUserType(TrainingType obj) throws Exception {
		boolean flag = false;
		int count = 0;
		try {
			NamedParameterJdbcTemplate namedParamJdbcTemplate = new NamedParameterJdbcTemplate(dataSource);

			String deleteQry = "DELETE from user_type WHERE user_type= :user_type; ";
			BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(obj);
			count = namedParamJdbcTemplate.update(deleteQry, paramSource);
			if (count > 0) {
				flag = true;
			}
		} catch (Exception e) {
			throw new Exception(e);
		}
		return flag;
	}

}
