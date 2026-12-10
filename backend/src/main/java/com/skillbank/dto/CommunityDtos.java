package com.skillbank.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;

public final class CommunityDtos {

    private CommunityDtos() {
    }

    public record CreateCommunityRequest(
            @NotBlank @Size(min = 3, max = 120) String name,
            @NotBlank @Size(min = 10, max = 1000) String description,
            @Size(max = 80) String category,
            @Size(max = 300) String coverImage
    ) {
    }

    public record CommunityDto(
            Long id,
            String name,
            String description,
            String category,
            String coverImage,
            UserDtos.BasicUser creator,
            long memberCount,
            String myRole,
            boolean member,
            Instant createdAt
    ) {
    }

    public record MemberDto(Long id, UserDtos.BasicUser user, String role, Instant joinedAt) {
    }

    public record CommunityPostDto(
            Long id,
            String content,
            UserDtos.BasicUser author,
            Instant createdAt,
            boolean mine
    ) {
    }

    public record CommunityDetail(
            CommunityDto community,
            List<MemberDto> members,
            List<CommunityPostDto> posts,
            boolean canModerate
    ) {
    }

    public record DiscussionRequest(@NotBlank @Size(max = 2000) String content) {
    }
}
