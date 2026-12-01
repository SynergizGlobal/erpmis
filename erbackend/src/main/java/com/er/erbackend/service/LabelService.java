package com.er.erbackend.service;

import java.util.List;

import com.er.erbackend.DTO.CreateLabelRequest;
import com.er.erbackend.DTO.LabelResponse;
import com.er.erbackend.DTO.MailLabelRequest;
import com.er.erbackend.DTO.InboxMailDTO;

public interface LabelService {

    List<LabelResponse> getAllLabels();

    LabelResponse createLabel(
        CreateLabelRequest request
    );

    LabelResponse updateLabel(
        Long id,
        CreateLabelRequest request
    );

    void deleteLabel(Long id);

    void addLabelToMail(
        MailLabelRequest request
    );

    void removeLabelFromMail(
        Long mailId,
        Long labelId
    );

    List<LabelResponse> getLabelsForMail(
        Long mailId
    );

    List<InboxMailDTO> getMailsByLabel(
        String labelName
    );
}