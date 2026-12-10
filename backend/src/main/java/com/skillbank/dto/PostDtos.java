package com.skillbank.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;

public final class PostDtos {

    private PostDtos() {
    }

    public record CreatePostRequest(
            @NotBlank @Size(max = 3000) String content,
            String visibility,
            List<@Size(max = 300) String> images,
            Long sharedPostId
    ) {
    }

    public record UpdatePostRequest(
            @NotBlank @Size(max = 3000) String content,
            String visibility
    ) {
    }

    public record CommentRequest(@NotBlank @Size(max = 1000) String content) {
    }

    public record PostDto(
            Long id,
            String content,
            String visibility,
            Instant createdAt,
            Instant updatedAt,
            UserDtos.BasicUser author,
            List<String> images,
            long likeCount,
            int commentCount,
            boolean likedByMe,
            boolean mine,
            boolean saved,
            PostDto sharedPost,
            Long communityId,
            String communityName
    ) {
    }

    public record CommentDto(
            Long id,
            String content,
            Instant createdAt,
            UserDtos.BasicUser author,
            boolean mine
    ) {
    }

    public record LikeResult(boolean liked, long likeCount) {
    }
}
