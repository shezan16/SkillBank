package com.skillbank.dto;

import com.skillbank.entity.enums.AccountStatus;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;

public final class UserDtos {

    private UserDtos() {
    }

    public record BasicUser(
            Long id,
            String fullName,
            String profilePicture,
            String university,
            String department,
            Integer semester
    ) {
    }

    public record SkillDto(Long id, String name, String type) {
    }

    public record ProfileDto(
            Long id,
            String fullName,
            String email,
            String role,
            AccountStatus status,
            String rejectionReason,
            String studentId,
            String university,
            String department,
            Integer semester,
            String bio,
            String interests,
            String achievements,
            String profilePicture,
            String coverImage,
            String githubUrl,
            String linkedinUrl,
            String portfolioUrl,
            List<SkillDto> teachSkills,
            List<SkillDto> learnSkills,
            long connectionCount,
            long postCount,
            long followerCount,
            boolean connected,
            boolean connectionPending,
            boolean following,
            boolean self,
            Instant joinedAt
    ) {
    }

    public record UpdateProfileRequest(
            @NotBlank @Size(min = 2, max = 120) String fullName,
            @Size(max = 500) String bio,
            @Size(max = 300) String interests,
            @Size(max = 1000) String achievements,
            @Size(max = 200) String githubUrl,
            @Size(max = 200) String linkedinUrl,
            @Size(max = 200) String portfolioUrl,
            @Size(max = 160) String university,
            @Size(max = 120) String department,
            @Min(1) @Max(12) Integer semester,
            @Size(max = 300) String profilePicture,
            @Size(max = 300) String coverImage
    ) {
    }

    public record SkillRequest(
            @NotBlank @Size(max = 80) String name,
            @NotBlank String type
    ) {
    }

    public record StudentCard(
            Long id,
            String fullName,
            String profilePicture,
            String university,
            String department,
            Integer semester,
            String headline,
            List<String> teachSkills,
            String relationship,
            boolean following,
            String matchReason
    ) {
    }
}
