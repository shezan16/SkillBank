package com.skillbank.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;

public final class SkillDtos {

    private SkillDtos() {
    }

    public record ExchangeRequestDto(
            Long id,
            UserDtos.BasicUser requester,
            UserDtos.BasicUser recipient,
            String teachSkill,
            String learnSkill,
            String message,
            String status,
            boolean incoming,
            Integer reviewRating,
            String reviewComment,
            Instant createdAt
    ) {
    }

    public record CreateExchangeRequest(
            @NotNull Long recipientId,
            @NotNull Long teachSkillId,
            @NotNull Long learnSkillId,
            @Size(max = 500) String message
    ) {
    }

    public record ReviewRequest(
            @NotNull @Min(1) @Max(5) Integer rating,
            @Size(max = 500) String comment
    ) {
    }

    public record SkillSuggestion(
            Long id,
            String name,
            long teachers,
            long learners
    ) {
    }

    public record SkillMatch(
            UserDtos.StudentCard student,
            List<String> canTeachYou,
            List<String> youCanTeach
    ) {
    }

    public record ExchangeOverview(
            List<ExchangeRequestDto> exchanges,
            List<SkillMatch> matches,
            List<SkillSuggestion> popularSkills
    ) {
    }

    public record SkillsResponse(List<UserDtos.SkillDto> teachSkills, List<UserDtos.SkillDto> learnSkills) {
    }

    public record NameRequest(@NotBlank @Size(max = 80) String name) {
    }
}
