package com.skillbank.controller;

import com.skillbank.dto.CommunityDtos;
import com.skillbank.dto.PageResponse;
import com.skillbank.service.CommunityService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/communities")
public class CommunityController {

    private final CommunityService communityService;

    public CommunityController(CommunityService communityService) {
        this.communityService = communityService;
    }

    @GetMapping
    public PageResponse<CommunityDtos.CommunityDto> list(@RequestParam(defaultValue = "") String q,
                                                         @RequestParam(defaultValue = "false") boolean mine,
                                                         @RequestParam(defaultValue = "0") int page,
                                                         @RequestParam(defaultValue = "12") int size) {
        return communityService.list(q, mine, page, size);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public CommunityDtos.CommunityDto create(@Valid @RequestBody CommunityDtos.CreateCommunityRequest request) {
        return communityService.create(request);
    }

    @GetMapping("/{id}")
    public CommunityDtos.CommunityDetail detail(@PathVariable Long id) {
        return communityService.detail(id);
    }

    @PutMapping("/{id}")
    public CommunityDtos.CommunityDto update(@PathVariable Long id,
                                             @Valid @RequestBody CommunityDtos.CreateCommunityRequest request) {
        return communityService.update(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        communityService.delete(id);
    }

    @PostMapping("/{id}/join")
    public CommunityDtos.CommunityDto join(@PathVariable Long id) {
        return communityService.join(id);
    }

    @DeleteMapping("/{id}/join")
    public CommunityDtos.CommunityDto leave(@PathVariable Long id) {
        return communityService.leave(id);
    }

    @PostMapping("/{id}/posts")
    @ResponseStatus(HttpStatus.CREATED)
    public CommunityDtos.CommunityPostDto post(@PathVariable Long id,
                                               @Valid @RequestBody CommunityDtos.DiscussionRequest request) {
        return communityService.postDiscussion(id, request);
    }

    @DeleteMapping("/posts/{postId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteDiscussion(@PathVariable Long postId) {
        communityService.deleteDiscussion(postId);
    }

    @PatchMapping("/{id}/members/{userId}")
    public CommunityDtos.MemberDto promote(@PathVariable Long id, @PathVariable Long userId,
                                           @RequestBody Map<String, String> body) {
        return communityService.promoteMember(id, userId, body.getOrDefault("role", "MEMBER"));
    }

    @DeleteMapping("/{id}/members/{userId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void remove(@PathVariable Long id, @PathVariable Long userId) {
        communityService.removeMember(id, userId);
    }
}
