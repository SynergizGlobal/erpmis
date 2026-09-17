package com.swr.swrbackend.service;

import java.util.List;

import com.swr.swrbackend.DTO.CreateLabelRequest;
import com.swr.swrbackend.DTO.LabelResponse;
import com.swr.swrbackend.DTO.MailLabelRequest;
import com.swr.swrbackend.DTO.InboxMailDTO;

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