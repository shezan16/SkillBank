package com.skillbank.service;

import com.skillbank.dto.NotificationDtos;
import com.skillbank.dto.PageResponse;
import com.skillbank.entity.Notification;
import com.skillbank.entity.User;
import com.skillbank.entity.enums.NotificationType;
import com.skillbank.exception.ApiException;
import com.skillbank.repository.NotificationRepository;
import com.skillbank.security.CurrentUser;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final DtoMapper mapper;
    private final CurrentUser currentUser;

    public NotificationService(NotificationRepository notificationRepository, DtoMapper mapper, CurrentUser currentUser) {
        this.notificationRepository = notificationRepository;
        this.mapper = mapper;
        this.currentUser = currentUser;
    }

    @Transactional
    public void notify(User recipient, User actor, NotificationType type, String message, Long referenceId) {
        if (recipient == null || actor == null || recipient.getId().equals(actor.getId())) {
            return;
        }
        Notification notification = new Notification();
        notification.setRecipient(recipient);
        notification.setActor(actor);
        notification.setType(type);
        notification.setMessage(message);
        notification.setReferenceId(referenceId);
        notificationRepository.save(notification);
    }

    @Transactional
    public void notifySystem(User recipient, NotificationType type, String message, Long referenceId) {
        Notification notification = new Notification();
        notification.setRecipient(recipient);
        notification.setType(type);
        notification.setMessage(message);
        notification.setReferenceId(referenceId);
        notificationRepository.save(notification);
    }

    @Transactional(readOnly = true)
    public NotificationDtos.NotificationsPage list(Pageable pageable) {
        User user = currentUser.get();
        Page<Notification> page = notificationRepository.findByRecipientIdOrderByCreatedAtDesc(user.getId(), pageable);
        return new NotificationDtos.NotificationsPage(
                page.getContent().stream().map(this::toDto).toList(),
                notificationRepository.countByRecipientIdAndReadFalse(user.getId()),
                page.isLast()
        );
    }

    @Transactional(readOnly = true)
    public NotificationDtos.UnreadCount unreadCount() {
        return new NotificationDtos.UnreadCount(
                notificationRepository.countByRecipientIdAndReadFalse(currentUser.id()));
    }

    @Transactional
    public void markRead(Long id) {
        User user = currentUser.get();
        Notification notification = notificationRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Notification not found"));
        if (!notification.getRecipient().getId().equals(user.getId())) {
            throw ApiException.forbidden("This notification does not belong to you");
        }
        notification.setRead(true);
        notificationRepository.save(notification);
    }

    @Transactional
    public void markAllRead() {
        notificationRepository.markAllRead(currentUser.id());
    }

    private NotificationDtos.NotificationDto toDto(Notification notification) {
        return new NotificationDtos.NotificationDto(
                notification.getId(),
                notification.getType().name(),
                notification.getMessage(),
                notification.getReferenceId(),
                notification.isRead(),
                mapper.basic(notification.getActor()),
                notification.getCreatedAt()
        );
    }
}
