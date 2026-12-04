	package com.er.erbackend.repo;
	
	import java.util.List;
	import java.util.Optional;
	
	import org.springframework.stereotype.Repository;
	import org.springframework.util.StringUtils;
	import org.springframework.beans.factory.annotation.Autowired;
	import org.springframework.jdbc.core.JdbcTemplate;
	
	import com.er.erbackend.DTO.User;
	import com.er.erbackend.entity.Contractor;
	import com.er.erbackend.entity.DocumentRepository;
	
	import lombok.RequiredArgsConstructor;
	
	@Repository
	@RequiredArgsConstructor
	public class ContractorRepository implements IContractorRepository {
	
	    private final ContractorJPARepository repository;  
	    private final IUserDao userDao;
	    
	    @Autowired
	    private JdbcTemplate jdbcTemplate;   
	
	    @Override
	    public List<Contractor> getAll() {
	        return repository.findAll();
	    }
	
	    @Override
	    public Contractor getById(String id) {
	        return repository.findById(id)
	                .orElseThrow(() -> new RuntimeException("Contractor not found"));
	    }
	
	    @Override
	    public Contractor create(Contractor c) throws Exception {
	        try {
	            c.setContractorId(generateContractorId());
	            Contractor saved = repository.save(c);
	
	           // createUserForContractor(saved);
	
	          //  System.out.println("=== createUserForContractor FINISHED");
	
	            return saved;
	
	        } catch (Exception e) {
	            e.printStackTrace();
	            throw new Exception(e);
	        }
	    }
	    
	    @Override
	    public List<String> getContractorSpecializations() throws Exception {
	        try {
	            String qry = "SELECT contractor_specialization FROM contractor_specialization ORDER BY contractor_specialization";
	            return jdbcTemplate.queryForList(qry, String.class);
	        } catch (Exception e) {
	            e.printStackTrace();
	            throw new Exception(e);
	        }
	    }
	    
	    
	    @Override
	    public Contractor update(String id, Contractor c) throws Exception {
	        try {
	            Contractor existing = repository.findById(id)
	                    .orElseThrow(() -> new RuntimeException("Contractor not found"));
	
	            existing.setContractorName(c.getContractorName());
	            existing.setContractorShortCode(c.getContractorShortCode());
	            existing.setPanNumber(c.getPanNumber());
	            existing.setSpecilaization(c.getSpecilaization());
	            existing.setAddress(c.getAddress());
	            existing.setPrimaryContact(c.getPrimaryContact());
	            existing.setPhoneNumber(c.getPhoneNumber());
	            existing.setEmail(c.getEmail());
	            existing.setGstNumber(c.getGstNumber());
	            existing.setBankName(c.getBankName());
	            existing.setIfscCode(c.getIfscCode());
	            existing.setAccountNo(c.getAccountNo());
	            existing.setBankAddress(c.getBankAddress());
	            existing.setRemarks(c.getRemarks());
	
	            Contractor saved = repository.save(existing);
	            //syncUserForContractor(saved);
	            return saved;
	
	        } catch (Exception e) {
	            throw new Exception(e);
	        }
	    }
	
	    @Override
	    public List<Contractor> getContractorsList(Contractor obj) throws Exception {
	        try {
	            String searchStr = (obj != null && !StringUtils.isEmpty(obj.getSearchStr()))
	                               ? obj.getSearchStr() : null;
	            return repository.searchContractors(searchStr);
	        } catch (Exception e) {
	            throw new Exception(e);
	        }
	    }
	    
	
	    // ─────────────────────────────────────────────
	    // PRIVATE HELPERS
	    // ─────────────────────────────────────────────
	
	    private String generateContractorId() {
	        Contractor last = repository.findTopByOrderByContractorIdDesc();
	        if (last == null) return "CON0001";
	        int num = Integer.parseInt(last.getContractorId().substring(3));
	        return "CON" + String.format("%04d", num + 1);
	    }
	
	    private void createUserForContractor(Contractor c) {
	        try {
	            User userObj = new User();
	            userObj.setUser_name(c.getContractorName());
	            userObj.setDesignation("Contractor");
	            userObj.setEmail_id(c.getEmail());
	            userObj.setMobile_number(
	            	    c.getPhoneNumber() == null || c.getPhoneNumber().trim().isEmpty()
	            	        ? null
	            	        : Long.parseLong(c.getPhoneNumber().trim())
	            	);
	            userObj.setPassword("YENE/LTM8RDMDc08qrSEVQ==");
	            userObj.setUser_role_code("CO");
	            userObj.setUser_role_name_fk("Contractor");
	            userObj.setUser_type_fk("Contractor");
	            userObj.setDepartment_fk("CON");
	            userObj.setIs_password_encrypted("true");
	            userObj.setIs_test_env_enabled("true");
	
	            userObj.setPermissions_check(new String[0]);
	
	            String newUserId = userDao.addUser(userObj);
	            System.out.println("Auto-created user for contractor "
	                    + c.getContractorId() + " → userId: " + newUserId);
	
	        } catch (Exception e) {
	            System.err.println("ERROR creating user for contractor: " + c.getContractorId());
	            e.printStackTrace();
	        }
	    }
	
	    private void syncUserForContractor(Contractor c) {
	        try {
	
	            User existingUser = null;
	
	            try {
	                User checkUser = new User();
	                checkUser.setUser_name(c.getContractorName());
	                existingUser = userDao.getUser(checkUser);
	            } catch (Exception e) {
	
	                System.out.println("No linked user found for contractor: "
	                        + c.getContractorId() + " — skipping sync");
	                return; 
	            }
	
	            if (existingUser != null) {
	                existingUser.setUser_name(c.getContractorName());
	                existingUser.setEmail_id(c.getEmail());
	                existingUser.setMobile_number(
	                	    c.getPhoneNumber() == null || c.getPhoneNumber().trim().isEmpty()
	                	        ? null
	                	        : Long.parseLong(c.getPhoneNumber().trim())
	                	);                userDao.updateUser(existingUser);
	                System.out.println("Synced user for contractor: " + c.getContractorId());
	            }
	
	        } catch (Exception e) {
	            System.err.println("Warning: Could not sync user for contractor "
	                    + c.getContractorId() + " → " + e.getMessage());
	        }
	    }
	    
	    
	    @Override
	    public Optional<String> findContractorShortCodeByUserId(String userId) {
	        if (userId == null || userId.isBlank()) {
	            return Optional.empty();
	        }

	        return repository.findContractorShortCodeByUserId(userId.trim());
	    }

	    @Override
	    public Optional<Contractor> findByEmail(String email) {
	        if (email == null || email.isBlank()) {
	            return Optional.empty();
	        }

	        return repository.findByEmail(email.trim());
	    }

	    @Override
	    public Optional<Contractor> findByContractorId(String contractorId) {
	        if (contractorId == null || contractorId.isBlank()) {
	            return Optional.empty();
	        }

	        return repository.findById(contractorId.trim());
	    }

	   

public boolean canEditEpcBillBank(String userId) {

    if (userId == null || userId.isBlank()) {
        return false;
    }

    String sql = """
        SELECT COUNT(*)
        FROM "user" u
        INNER JOIN contractor c
            ON c.contractor_id = u.organization
        WHERE u.user_id = ?
          AND c.contractor_specilization_fk IN (
              'Construction HQ',
              'Construction Site Office'
          )
        """;

    Integer count = jdbcTemplate.queryForObject(
        sql, Integer.class, userId
    );

    return count != null && count > 0;
}

		
	}