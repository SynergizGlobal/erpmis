package com.er.erbackend.repo;

import com.er.erbackend.entity.EpcBillBank;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface EpcBillBankRepository
        extends JpaRepository<EpcBillBank, Long> {

    boolean existsByContractIdAndBillNo(
        String contractId,
        String billNo
    );

    Optional<EpcBillBank> findByContractIdAndBillNo(
        String contractId,
        String billNo
    );

    List<EpcBillBank> findByProjectIdAndContractIdOrderByBillDateDesc(
        String projectId,
        String contractId
    );

    List<EpcBillBank> findByProjectIdOrderByBillDateDesc(
            String projectId
    );
    
    List<EpcBillBank> findByContractIdOrderByBillDateDesc(
            String contractId
    );
    List<EpcBillBank> findAllByOrderByBillDateDesc();

}