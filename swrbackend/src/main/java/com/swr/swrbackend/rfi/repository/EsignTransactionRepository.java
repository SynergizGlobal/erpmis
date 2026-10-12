package com.swr.swrbackend.rfi.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.swr.swrbackend.rfi.entity.EsignTransaction;


@Repository
public interface EsignTransactionRepository
        extends JpaRepository<EsignTransaction, Long> {

    Optional<EsignTransaction> findByTxnId(String txnId);

}