package com.swr.swrbackend.reference.IMPLdao;

import java.sql.PreparedStatement;
import java.sql.Statement;
import java.util.List;
import java.util.regex.Pattern;

import javax.sql.DataSource;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.BeanPropertyRowMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;

import com.swr.swrbackend.reference.Idao.ApprovalMatrixDao;
import com.swr.swrbackend.reference.model.TrainingType;



@Repository
public class ApprovalMatrixDaoImpl implements ApprovalMatrixDao {
	@Autowired
	DataSource dataSource;
	
	@Autowired
	JdbcTemplate jdbcTemplate ;
	
	@Override
	public TrainingType getApprovalMatrixDetails(TrainingType obj) throws Exception {

	    try {

	        // Approval Authorities
	    	//String qry = "SELECT approval_authority FROM approval_authority";
	    	
	    	String qry = "SELECT approval_authority FROM approval_authority "
	    	        + "ORDER BY CASE approval_authority "
	    	        + "WHEN 'Proof Consultant' THEN 1 "
	    	        + "WHEN 'Site Office' THEN 2 "
	    	        + "WHEN 'Divisional Office' THEN 3 "
	    	        + "WHEN 'Con. HQ' THEN 4 "
	    	        + "WHEN 'WR HQ' THEN 5 "
	    	        + "WHEN 'CRS' THEN 6 "
	    	        + "ELSE 99 END";

	    	List<TrainingType> approvalList = jdbcTemplate.query(
	    	    qry,
	    	    (rs, rowNum) -> {
	    	        TrainingType t = new TrainingType();
	    	        t.setApproval_authority(rs.getString("approval_authority"));
	    	        return t;
	    	    });

	    	obj.setdList1(approvalList);   

	        // Existing Matrix
	    	String qry1 = "SELECT matrix_id, drawing_type, approval_authority, approval_order FROM drawing_approval_matrix";
	     
	    	
	        List<TrainingType> matrixList = jdbcTemplate.query(
	                qry1,
	                new BeanPropertyRowMapper<>(TrainingType.class));
	
	     	        obj.setCountList(matrixList);

	    } catch (Exception e) {
	        e.printStackTrace();
	        throw new Exception(e);
	    }

	    return obj;
	}


	@Override
	public TrainingType getDrawingTypeDetails(TrainingType obj) throws Exception {
		try {

	        String qry = "SELECT drawing_type FROM drawing_type";
	      /*  String qry = "SELECT drawing_type FROM drawing_type"
	                + "ORDER BY CASE drawing_type"
	                + "WHEN 'Proof Consultant' THEN 1 "
	                + "WHEN 'Site Office' THEN 2 "
	                + "WHEN 'Div. Office' THEN 3 "
	                + "WHEN 'Con. HQ' THEN 4 "
	                + "WHEN 'WR HQ' THEN 5 "
	                + "ELSE 99 "
	                + "END";*/

	        List<TrainingType> drawingTypeList = jdbcTemplate.query(
	                qry,
	                new BeanPropertyRowMapper<>(TrainingType.class));

	        obj.setdList1(drawingTypeList);

	    } catch (Exception e) {
	        e.printStackTrace();
	        throw new Exception(e);
	    }

	    return obj;
	}

//	@Override
//	public boolean addApprovalMatrix(TrainingType obj) throws Exception {
//		boolean flag = false;
//		try {
//			NamedParameterJdbcTemplate namedParamJdbcTemplate = new NamedParameterJdbcTemplate(dataSource);
//			String insertQry = "INSERT INTO drawing_approval_matrix"
//					+ "( approval_authority) VALUES (:approval_authority)";
//			
//			BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(obj);		 
//			int count = namedParamJdbcTemplate.update(insertQry, paramSource);			
//			if(count > 0) {
//				flag = true;
//			}
//		}catch(Exception e){ 
//			e.printStackTrace();
//			throw new Exception(e);
//		}
//		return flag;
//	}

	@Override
	public void updateApprovalMatrixStatus(TrainingType obj) throws Exception {

	    String sql =
	        "UPDATE drawing_approval_matrix\r\n"
	        + "SET approval_order=?\r\n"
	        + "WHERE matrix_id=?";

	    jdbcTemplate.update(
	        sql,
	        obj.getApproval_order(),
	        obj.getMatrix_id()
	    );
	}
	
	@Override
	public int insertApprovalMatrix(TrainingType obj) throws Exception {

		  String sql =
			        "INSERT INTO drawing_approval_matrix\r\n"
			        + "(drawing_type, approval_authority, approval_order)\r\n"
			        + "VALUES (?,?,?)";

			    KeyHolder keyHolder = new GeneratedKeyHolder();

			    jdbcTemplate.update(connection -> {

			        PreparedStatement ps = connection.prepareStatement(
			                sql,
			                Statement.RETURN_GENERATED_KEYS);

			        ps.setString(1, obj.getDrawing_type());
			        ps.setString(2, obj.getApproval_authority());
			        ps.setInt(3, obj.getApproval_order());

			        return ps;

			    }, keyHolder);

			    return keyHolder.getKey().intValue();

//	    return matrixId;
	}
	
	
//	@Override
//	public boolean updateApprovalMatrix(TrainingType obj) throws Exception {
//		boolean flag = false;
//		int count = 0;
//		try {
//			NamedParameterJdbcTemplate namedParamJdbcTemplate = new NamedParameterJdbcTemplate(dataSource);
//			List<TrainingType> tablesList = getTablesList(obj);
//			List<TrainingType> list = getDataDetails(obj);
//			obj.setdList(list);
//
//			String disableQry = "Alter Table approval_authority NOCHECK Constraint All ";
//			BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(obj);		 
//			namedParamJdbcTemplate.update(disableQry, paramSource);	
//			
//			String  updatereferenceTableQry = "UPDATE approval_authority SET approval_authority= :value_new WHERE approval_authority= :value_old " ;
//			paramSource = new BeanPropertySqlParameterSource(obj);		 
//			count = namedParamJdbcTemplate.update(updatereferenceTableQry, paramSource);	
//			
//			for (TrainingType bObj : obj.getdList()) {
//				
//				String updateTableQry = "UPDATE "+bObj.getTable_name()+" SET "+bObj.getColumn_name()+" =:value_new WHERE "+bObj.getColumn_name()+"= :value_old " ;
//				
//				 paramSource = new BeanPropertySqlParameterSource(obj);		 
//				 namedParamJdbcTemplate.update(updateTableQry, paramSource);	
//			}
//			String  enableQry =	"Alter Table approval_authority CHECK Constraint All";
//			paramSource = new BeanPropertySqlParameterSource(obj);	
//			namedParamJdbcTemplate.update(enableQry, paramSource);
//			if(count > 0) {
//				flag = true;
//			}
//		}catch(Exception e){ 
//			e.printStackTrace();
//			throw new Exception(e);
//		}
//		return flag;
//	}

//	@Override
//	public boolean deleteApprovalMatrix(TrainingType obj) throws Exception {
//		boolean flag = false;
//		int count = 0;
//		try {
//			NamedParameterJdbcTemplate namedParamJdbcTemplate = new NamedParameterJdbcTemplate(dataSource);
//
//			String deleteQry ="DELETE from approval_authority WHERE approval_authority= :approval_authority; ";
//			BeanPropertySqlParameterSource paramSource = new BeanPropertySqlParameterSource(obj);		 
//			 count = namedParamJdbcTemplate.update(deleteQry, paramSource);
//			if(count > 0) {
//				flag = true;
//			}
//		}catch(Exception e){ 
//		throw new Exception(e);
//		}
//		return flag;
//	}
//	
	private List<TrainingType> getTablesList(TrainingType obj) throws Exception {
		List<TrainingType> tablesList = null;
		try {
			String qry = "select  object_name(fkx.fkeyid) as tName,\r\n" + 
					"        \r\n" + 
					"        col_name(fkx.fkeyid, fkx.fkey) as COLUMN_NAME,\r\n" + 
					"		'' as CONSTRAINT_NAME,\r\n" + 
					"        object_name(fkx.rkeyid) as REFERENCED_TABLE_NAME,\r\n" + 
					"        col_name(fkx.rkeyid, fkx.rkey) as REFERENCED_COLUMN_NAME\r\n" + 
					"from sysforeignkeys fkx \r\n" + 
					"inner join sys.tables t on object_name(fkx.rkeyid)=t.name \r\n" + 
					"inner join sys.schemas s on s.schema_id=t.schema_id \r\n" + 
					"where object_name(fkx.rkeyid)='approval_authority' and s.name='dbo'\r\n" + 
					"order by object_name(fkx.fkeyid), fkx.keyno";
			
			tablesList = jdbcTemplate.query( qry, new BeanPropertyRowMapper<TrainingType>(TrainingType.class));	
			

			for(TrainingType tName : tablesList) {
				 String name = tName.gettName();
				 name = name.replaceAll("[_]", " ");  
				 String regex = "\\b(.)(.*?)\\b";
			     String captilizedName = Pattern.compile(regex).matcher(name).replaceAll(
			            matche -> matche.group(1).toUpperCase() + matche.group(2)
			     );
			     tName.setCaptiliszedTableName(captilizedName);
			}
		}catch(Exception e){ 
			e.printStackTrace();
			throw new Exception(e);
		}
		return tablesList;
	}

	private List<TrainingType> getDataDetails(TrainingType obj) throws Exception {
		List<TrainingType> list = null;
		try {
			String qry = "select  object_name(fkx.fkeyid) as TABLE_NAME,\r\n" + 
					"        \r\n" + 
					"        col_name(fkx.fkeyid, fkx.fkey) as COLUMN_NAME,\r\n" + 
					"		'' as CONSTRAINT_NAME,\r\n" + 
					"        object_name(fkx.rkeyid) as REFERENCED_TABLE_NAME,\r\n" + 
					"        col_name(fkx.rkeyid, fkx.rkey) as REFERENCED_COLUMN_NAME\r\n" + 
					"from sysforeignkeys fkx \r\n" + 
					"inner join sys.tables t on object_name(fkx.rkeyid)=t.name \r\n" + 
					"inner join sys.schemas s on s.schema_id=t.schema_id \r\n" + 
					"where object_name(fkx.rkeyid)='approval_authority' and s.name='dbo'\r\n" + 
					"order by object_name(fkx.fkeyid), fkx.keyno";
			
			 list = jdbcTemplate.query( qry, new BeanPropertyRowMapper<TrainingType>(TrainingType.class));		
		}catch(Exception e){ 
			e.printStackTrace();
			throw new Exception(e);
		}
		return list;
	}
}