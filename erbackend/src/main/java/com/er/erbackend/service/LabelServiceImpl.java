package com.er.erbackend.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.er.erbackend.DTO.CreateLabelRequest;
import com.er.erbackend.DTO.LabelResponse;
import com.er.erbackend.DTO.MailLabelRequest;
import com.er.erbackend.entity.Label;
import com.er.erbackend.entity.Mail;
import com.er.erbackend.entity.MailLabel;
import com.er.erbackend.entity.User;
import com.er.erbackend.repo.LoginRepository;
import com.er.erbackend.repo.LabelRepository;
import com.er.erbackend.repo.MailLabelRepository;
import com.er.erbackend.repo.MailRepository;

import com.er.erbackend.DTO.InboxMailDTO;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional
public class LabelServiceImpl implements LabelService {

    private final LabelRepository labelRepository;

    private final MailLabelRepository mailLabelRepository;

    private final MailRepository mailRepository;

    private final LoginRepository loginRepository;

    @Override
    @Transactional(readOnly = true)
    public List<LabelResponse> getAllLabels() {

        return labelRepository
            .findAllByOrderByNameAsc()
            .stream()
            .map(this::toResponse)
            .toList();
    }

    @Override
    public LabelResponse createLabel(
        CreateLabelRequest request
    ) {

        if (request == null ||
            request.getName() == null ||
            request.getName().trim().isEmpty()) {

            throw new IllegalArgumentException(
                "Label name is required"
            );
        }

        String name = request.getName().trim();

        if (labelRepository.existsByNameIgnoreCase(name)) {

            throw new IllegalArgumentException(
                "Label already exists: " + name
            );
        }

        String color = request.getColor();

        if (color == null || color.trim().isEmpty()) {
            color = "#2563EB";
        }

        Label label = new Label(
            name,
            color
        );

        label = labelRepository.save(label);

        return toResponse(label);
    }

    @Override
    public LabelResponse updateLabel(
        Long id,
        CreateLabelRequest request
    ) {

        Label label = labelRepository
            .findById(id)
            .orElseThrow(() ->
                new RuntimeException(
                    "Label not found: " + id
                )
            );

        if (request.getName() != null &&
            !request.getName().trim().isEmpty()) {

            String newName =
                request.getName().trim();

            labelRepository
                .findByNameIgnoreCase(newName)
                .ifPresent(existing -> {

                    if (!existing.getId().equals(id)) {
                        throw new IllegalArgumentException(
                            "Label already exists: " + newName
                        );
                    }
                });

            label.setName(newName);
        }

        if (request.getColor() != null &&
            !request.getColor().trim().isEmpty()) {

            label.setColor(
                request.getColor().trim()
            );
        }

        label = labelRepository.save(label);

        return toResponse(label);
    }

    @Override
    public void deleteLabel(Long id) {

        if (!labelRepository.existsById(id)) {

            throw new RuntimeException(
                "Label not found: " + id
            );
        }

        /*
         * mail_label has ON DELETE CASCADE
         * for label_id, so related mappings
         * will automatically be removed.
         */
        labelRepository.deleteById(id);
    }

    @Override
    public void addLabelToMail(
        MailLabelRequest request
    ) {

        if (request == null ||
            request.getMailId() == null ||
            request.getLabelId() == null) {

            throw new IllegalArgumentException(
                "mailId and labelId are required"
            );
        }

        Mail mail = mailRepository
            .findById(request.getMailId())
            .orElseThrow(() ->
                new RuntimeException(
                    "Mail not found: " +
                    request.getMailId()
                )
            );

        Label label = labelRepository
            .findById(request.getLabelId())
            .orElseThrow(() ->
                new RuntimeException(
                    "Label not found: " +
                    request.getLabelId()
                )
            );

        boolean exists =
            mailLabelRepository
                .existsByMailIdAndLabelId(
                    request.getMailId(),
                    request.getLabelId()
                );

        if (!exists) {

            MailLabel mailLabel =
                new MailLabel(
                    mail,
                    label
                );

            mailLabelRepository.save(
                mailLabel
            );
        }
    }

    @Override
    public void removeLabelFromMail(
        Long mailId,
        Long labelId
    ) {

        mailLabelRepository
            .deleteByMailIdAndLabelId(
                mailId,
                labelId
            );
    }

    @Override
    @Transactional(readOnly = true)
    public List<LabelResponse> getLabelsForMail(
        Long mailId
    ) {

        return mailLabelRepository
            .findByMailId(mailId)
            .stream()
            .map(MailLabel::getLabel)
            .map(this::toResponse)
            .toList();
    }

    private LabelResponse toResponse(
        Label label
    ) {

        return new LabelResponse(
            label.getId(),
            label.getName(),
            label.getColor()
        );
    }

    
    @Override
    @Transactional(readOnly = true)
    public List<InboxMailDTO> getMailsByLabel(String labelName) {

        if (labelName == null || labelName.trim().isEmpty()) {
            return List.of();
        }

        Label label = labelRepository
            .findByNameIgnoreCase(labelName.trim())
            .orElseThrow(() ->
                new RuntimeException("Label not found: " + labelName)
            );

        return mailLabelRepository
            .findByLabelId(label.getId())
            .stream()
            .map(MailLabel::getMail)
            .filter(mail -> mail != null)
            .map(mail -> {

                // Resolve the sender's username using senderId.
                String senderName = null;

                if (mail.getSenderId() != null
                        && !mail.getSenderId().trim().isEmpty()) {

                    User sender = loginRepository
                        .findById(mail.getSenderId().trim())
                        .orElse(null);

                    if (sender != null) {
                        senderName = sender.getUserName();
                    }
                }

                return InboxMailDTO.builder()
                    .id(mail.getId())
                    .mailId(mail.getId())

                    .senderId(mail.getSenderId())
                    .senderName(senderName)

                    .subject(mail.getSubject())
                    .body(mail.getBody())

                    .referenceId(mail.getReferenceId())
                    .category(mail.getCategory())

                    .priority(
                        mail.getPriority() != null
                            ? mail.getPriority().name()
                            : null
                    )

                    .requiredResponse(
                        Boolean.TRUE.equals(mail.getRequiredResponse())
                    )

                    .targetResponseDate(mail.getTargetResponseDate())

                    .createdAt(mail.getCreatedAt())
                    .sentAt(mail.getSentAt())

                    .starred(Boolean.TRUE.equals(mail.getStarred()))
                    .draft(Boolean.TRUE.equals(mail.getDraft()))
                    .archived(Boolean.TRUE.equals(mail.getArchived()))
                    .deleted(Boolean.TRUE.equals(mail.getDeleted()))

                    .parentMailId(mail.getParentMailId())
                    .threadId(
                        mail.getThreadId() != null
                            ? mail.getThreadId()
                            : mail.getId()
                    )

                    .build();
            })
            .toList();
    }
}