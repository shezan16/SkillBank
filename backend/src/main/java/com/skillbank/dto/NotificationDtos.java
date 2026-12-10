package com.skillbank.dto;

import com.skillbank.entity.enums.ReportTarget;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;

public final class NotificationDtos {

    private NotificationDtos() {
    }

    public record NotificationDto(
            Long id,
            String type,
            String message,
            Long referenceId,
            boolean read,
            UserDtos.BasicUser actor,
            Instant createdAt
    ) {
    }

    public record UnreadCount(long count) {
    }

    public record NotificationsPage(List<NotificationDto> items, long unreadCount, boolean last) {
    }

    public record CreateReportRequest(
            @NotNull ReportTarget targetType,
            @NotNull Long targetId,
            @NotBlank @Size(max = 500) String reason
    ) {
    }
}
