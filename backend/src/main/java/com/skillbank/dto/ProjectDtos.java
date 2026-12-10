package com.skillbank.dto;

import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public final class ProjectDtos {

    private ProjectDtos() {
    }

    public record CreateProjectRequest(
            @NotBlank @Size(min = 4, max = 150) String title,
            @NotBlank @Size(min = 20, max = 3000) String description,
            @NotNull @Min(2) @Max(50) Integer teamSize,
            @NotNull @Future LocalDate deadline,
            List<@Size(max = 80) String> requiredSkills
    ) {
    }

    public record ApplicationDto(
            Long id,
            UserDtos.BasicUser applicant,
            String message,
            String status,
            Instant createdAt
    ) {
    }

    public record ProjectMemberDto(Long id, UserDtos.BasicUser user, String role, Instant joinedAt) {
    }

    public record ProjectDto(
            Long id,
            String title,
            String description,
            Integer teamSize,
            LocalDate deadline,
            String status,
            UserDtos.BasicUser owner,
            List<String> requiredSkills,
            long memberCount,
            List<ProjectMemberDto> members,
            List<ApplicationDto> applications,
            String myApplicationStatus,
            boolean ownerViewer,
            boolean memberViewer,
            Instant createdAt
    ) {
    }

    public record ApplyRequest(@Size(max = 500) String message) {
    }

    public record UpdateStatusRequest(@NotBlank String status) {
    }
}
