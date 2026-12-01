package com.er.erbackend.repo;

import com.er.erbackend.entity.TestObligationStage;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TestObligationStageRepository extends JpaRepository<TestObligationStage, Long> {

    List<TestObligationStage> findByTestObligationIdOrderByDayOffsetAsc(Long testObligationId);
}
