package com.skillbank.dto;

import java.time.Instant;

public final class AdminDtos {

    private AdminDtos() {
    }

    public record PlatformStats(
            long totalStudents,
            long pendingVerifications,
            long verifiedStudents,
            long rejectedStudents,
            long suspendedStudents,
            long posts,
            long communities,
            long projects,
            long openReports,
            long connections,
            long exchanges,
            long unreadNotifications
    ) {
    }

    public record AdminStudentRow(
            Long id,
            String fullName,
            String email,
            String university,
            String studentId,
            String department,
            Integer semester,
            String status,
            String role,
            Instant createdAt
    ) {
    }

    public record VerificationAction(String reason) {
    }

    public record AdminReportRow(
            Long id,
            String targetType,
            Long targetId,
            String reason,
            String status,
            String reporterName,
            Instant createdAt
    ) {
    }
}
