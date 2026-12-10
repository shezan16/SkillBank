package com.skillbank.service;

import com.skillbank.dto.MessageDtos;
import com.skillbank.entity.Conversation;
import com.skillbank.entity.Message;
import com.skillbank.entity.User;
import com.skillbank.entity.enums.AccountStatus;
import com.skillbank.entity.enums.NotificationType;
import com.skillbank.exception.ApiException;
import com.skillbank.repository.ConversationRepository;
import com.skillbank.repository.MessageRepository;
import com.skillbank.repository.UserRepository;
import com.skillbank.security.CurrentUser;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

@Service
public class MessageService {

    private final ConversationRepository conversationRepository;
    private final MessageRepository messageRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;
    private final DtoMapper mapper;
    private final CurrentUser currentUser;

    public MessageService(ConversationRepository conversationRepository,
                          MessageRepository messageRepository,
                          UserRepository userRepository,
                          NotificationService notificationService,
                          DtoMapper mapper,
                          CurrentUser currentUser) {
        this.conversationRepository = conversationRepository;
        this.messageRepository = messageRepository;
        this.userRepository = userRepository;
        this.notificationService = notificationService;
        this.mapper = mapper;
        this.currentUser = currentUser;
    }

    @Transactional(readOnly = true)
    public List<MessageDtos.ConversationDto> conversations() {
        User me = currentUser.requireVerified();
        return conversationRepository.findAllForUser(me.getId()).stream()
                .map(conversation -> dto(conversation, me))
                .toList();
    }

    @Transactional
    public MessageDtos.ConversationDto start(Long userId) {
        User me = currentUser.requireVerified();
        if (me.getId().equals(userId)) {
            throw ApiException.badRequest("You cannot message yourself");
        }
        User other = userRepository.findById(userId).orElseThrow(() -> ApiException.notFound("Student not found"));
        if (other.getStatus() != AccountStatus.VERIFIED) {
            throw ApiException.badRequest("This student is not verified yet");
        }
        Conversation conversation = conversationRepository.findBetween(me.getId(), userId)
                .orElseGet(() -> {
                    Conversation created = new Conversation();
                    created.setUserOne(me);
                    created.setUserTwo(other);
                    return conversationRepository.save(created);
                });
        return dto(conversation, me);
    }

    @Transactional
    public MessageDtos.ConversationView view(Long conversationId, int page, int size) {
        User me = currentUser.requireVerified();
        Conversation conversation = participant(conversationId, me);
        messageRepository.markConversationRead(conversationId, me.getId(), Instant.now());
        List<MessageDtos.MessageDto> messages = new ArrayList<>(messageRepository
                .findByConversationIdOrderByCreatedAtDesc(conversationId,
                        PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100)))
                .getContent().stream().map(message -> toDto(message, me)).toList());
        Collections.reverse(messages);
        return new MessageDtos.ConversationView(dto(conversation, me), messages);
    }

    @Transactional
    public MessageDtos.MessageDto send(Long conversationId, MessageDtos.SendMessageRequest request) {
        User me = currentUser.requireVerified();
        Conversation conversation = participant(conversationId, me);
        Message message = new Message();
        message.setConversation(conversation);
        message.setSender(me);
        message.setContent(request.content().trim());
        messageRepository.save(message);
        conversation.setLastMessageAt(Instant.now());
        conversationRepository.save(conversation);
        User other = conversation.otherUser(me);
        notificationService.notify(other, me, NotificationType.NEW_MESSAGE,
                "New message from " + me.getFullName(), conversation.getId());
        return toDto(message, me);
    }

    @Transactional
    public void markRead(Long conversationId) {
        User me = currentUser.get();
        participant(conversationId, me);
        messageRepository.markConversationRead(conversationId, me.getId(), Instant.now());
    }

    @Transactional(readOnly = true)
    public long unreadCount() {
        User me = currentUser.get();
        return conversationRepository.findAllForUser(me.getId()).stream()
                .mapToLong(conversation -> messageRepository
                        .countByConversationIdAndReadAtIsNullAndSenderIdNot(conversation.getId(), me.getId()))
                .sum();
    }

    private Conversation participant(Long conversationId, User me) {
        Conversation conversation = conversationRepository.findById(conversationId)
                .orElseThrow(() -> ApiException.notFound("Conversation not found"));
        if (!conversation.getUserOne().getId().equals(me.getId())
                && !conversation.getUserTwo().getId().equals(me.getId())) {
            throw ApiException.forbidden("You are not part of this conversation");
        }
        return conversation;
    }

    private MessageDtos.ConversationDto dto(Conversation conversation, User me) {
        Message last = messageRepository.findFirstByConversationIdOrderByCreatedAtDesc(conversation.getId());
        return new MessageDtos.ConversationDto(
                conversation.getId(),
                mapper.basic(conversation.otherUser(me)),
                last != null ? (last.getSender().getId().equals(me.getId()) ? "You: " : "") + last.getContent() : null,
                conversation.getLastMessageAt(),
                messageRepository.countByConversationIdAndReadAtIsNullAndSenderIdNot(conversation.getId(), me.getId())
        );
    }

    private MessageDtos.MessageDto toDto(Message message, User me) {
        return new MessageDtos.MessageDto(
                message.getId(),
                message.getSender().getId(),
                message.getSender().getId().equals(me.getId()),
                message.getContent(),
                message.getCreatedAt(),
                message.getReadAt()
        );
    }
}
