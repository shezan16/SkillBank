package com.skillbank.controller;

import com.skillbank.dto.PageResponse;
import com.skillbank.dto.PostDtos;
import com.skillbank.service.PostService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/posts")
public class PostController {

    private final PostService postService;

    public PostController(PostService postService) {
        this.postService = postService;
    }

    @GetMapping("/feed")
    public PageResponse<PostDtos.PostDto> feed(@RequestParam(defaultValue = "0") int page,
                                               @RequestParam(defaultValue = "10") int size) {
        return postService.feed(page, size);
    }

    @GetMapping("/saved")
    public PageResponse<PostDtos.PostDto> saved(@RequestParam(defaultValue = "0") int page,
                                                @RequestParam(defaultValue = "10") int size) {
        return postService.saved(page, size);
    }

    @GetMapping("/search")
    public PageResponse<PostDtos.PostDto> search(@RequestParam String q,
                                                 @RequestParam(defaultValue = "0") int page,
                                                 @RequestParam(defaultValue = "10") int size) {
        return postService.search(q, page, size);
    }

    @GetMapping("/user/{userId}")
    public PageResponse<PostDtos.PostDto> byAuthor(@PathVariable Long userId,
                                                   @RequestParam(defaultValue = "0") int page,
                                                   @RequestParam(defaultValue = "10") int size) {
        return postService.byAuthor(userId, page, size);
    }

    @GetMapping("/{id}")
    public PostDtos.PostDto get(@PathVariable Long id) {
        return postService.get(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PostDtos.PostDto create(@Valid @RequestBody PostDtos.CreatePostRequest request) {
        return postService.create(request);
    }

    @PutMapping("/{id}")
    public PostDtos.PostDto update(@PathVariable Long id, @Valid @RequestBody PostDtos.UpdatePostRequest request) {
        return postService.update(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        postService.delete(id);
    }

    @PostMapping("/{id}/like")
    public PostDtos.LikeResult like(@PathVariable Long id) {
        return postService.toggleLike(id);
    }

    @GetMapping("/{id}/comments")
    public List<PostDtos.CommentDto> comments(@PathVariable Long id) {
        return postService.comments(id);
    }

    @PostMapping("/{id}/comments")
    @ResponseStatus(HttpStatus.CREATED)
    public PostDtos.CommentDto addComment(@PathVariable Long id, @Valid @RequestBody PostDtos.CommentRequest request) {
        return postService.addComment(id, request);
    }

    @PutMapping("/comments/{commentId}")
    public PostDtos.CommentDto updateComment(@PathVariable Long commentId,
                                             @Valid @RequestBody PostDtos.CommentRequest request) {
        return postService.updateComment(commentId, request);
    }

    @DeleteMapping("/comments/{commentId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteComment(@PathVariable Long commentId) {
        postService.deleteComment(commentId);
    }

    @PostMapping("/{id}/save")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void save(@PathVariable Long id) {
        postService.save(id);
    }

    @DeleteMapping("/{id}/save")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void unsave(@PathVariable Long id) {
        postService.unsave(id);
    }
}
