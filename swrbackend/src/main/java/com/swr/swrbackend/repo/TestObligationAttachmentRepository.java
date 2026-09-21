package com.swr.swrbackend.repo;

import com.swr.swrbackend.entity.TestObligationAttachment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TestObligationAttachmentRepository extends JpaRepository<TestObligationAttachment, Long> {

    List<TestObligationAttachment> findByTestObligationId(Long testObligationId);
}
