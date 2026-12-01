package com.er.erbackend.repo;

import com.er.erbackend.entity.TestObligationAttachment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TestObligationAttachmentRepository extends JpaRepository<TestObligationAttachment, Long> {

    List<TestObligationAttachment> findByTestObligationId(Long testObligationId);
}
