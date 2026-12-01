package com.er.erbackend.rfi.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.er.erbackend.rfi.entity.EsignTransaction;


@Repository
public interface EsignTransactionRepository
        extends JpaRepository<EsignTransaction, Long> {

    Optional<EsignTransaction> findByTxnId(String txnId);

}