package com.swr.swrbackend.repo;

import com.swr.swrbackend.entity.NcrObservation;
import com.swr.swrbackend.enums.NcrStatus;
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