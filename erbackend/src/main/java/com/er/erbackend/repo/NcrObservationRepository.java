package com.er.erbackend.repo;

import com.er.erbackend.entity.NcrObservation;
import com.er.erbackend.enums.NcrStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.List;
import java.util.Optional;

public interface NcrObservationRepository extends JpaRepository<NcrObservation, Long>,
        JpaSpecificationExecutor<NcrObservation> {

    Optional<NcrObservation> findByNcrCode(String ncrCode);

    List<NcrObservation> findByTestObligationId(Long testObligationId);

    List<NcrObservation> findByContractIdAndStatus(String contractId, NcrStatus status);

    List<NcrObservation> findByContractId(String contractId);

    List<NcrObservation> findByStatusInAndTargetClosureDateIsNotNull(List<NcrStatus> statuses);
}