package com.skillbank.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;

public final class MessageDtos {

    private MessageDtos() {
    }

    public record ConversationDto(
            Long id,
            UserDtos.BasicUser otherUser,
            String lastMessage,
            Instant lastMessageAt,
            long unreadCount
    ) {
    }

    public record MessageDto(
            Long id,
            Long senderId,
            boolean mine,
            String content,
            Instant createdAt,
            Instant readAt
    ) {
    }

    public record SendMessageRequest(@NotBlank @Size(max = 2000) String content) {
    }

    public record StartConversationRequest(@NotNull Long userId) {
    }

    public record ConversationView(ConversationDto conversation, List<MessageDto> messages) {
    }
}
