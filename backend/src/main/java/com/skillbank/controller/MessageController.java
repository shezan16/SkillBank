package com.skillbank.controller;

import com.skillbank.dto.MessageDtos;
import com.skillbank.service.MessageService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/messages")
public class MessageController {

    private final MessageService messageService;

    public MessageController(MessageService messageService) {
        this.messageService = messageService;
    }

    @GetMapping("/conversations")
    public List<MessageDtos.ConversationDto> conversations() {
        return messageService.conversations();
    }

    @PostMapping("/conversations")
    @ResponseStatus(HttpStatus.CREATED)
    public MessageDtos.ConversationDto start(@Valid @RequestBody MessageDtos.StartConversationRequest request) {
        return messageService.start(request.userId());
    }

    @GetMapping("/conversations/{id}")
    public MessageDtos.ConversationView view(@PathVariable Long id,
                                             @RequestParam(defaultValue = "0") int page,
                                             @RequestParam(defaultValue = "50") int size) {
        return messageService.view(id, page, size);
    }

    @PostMapping("/conversations/{id}/messages")
    @ResponseStatus(HttpStatus.CREATED)
    public MessageDtos.MessageDto send(@PathVariable Long id,
                                       @Valid @RequestBody MessageDtos.SendMessageRequest request) {
        return messageService.send(id, request);
    }

    @PostMapping("/conversations/{id}/read")
    public Map<String, String> read(@PathVariable Long id) {
        messageService.markRead(id);
        return Map.of("message", "Marked as read");
    }

    @GetMapping("/unread-count")
    public Map<String, Long> unreadCount() {
        return Map.of("count", messageService.unreadCount());
    }
}
