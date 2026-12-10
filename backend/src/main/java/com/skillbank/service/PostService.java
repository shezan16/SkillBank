package com.skillbank.service;

import com.skillbank.dto.PageResponse;
import com.skillbank.dto.PostDtos;
import com.skillbank.entity.Comment;
import com.skillbank.entity.Post;
import com.skillbank.entity.PostImage;
import com.skillbank.entity.PostLike;
import com.skillbank.entity.SavedPost;
import com.skillbank.entity.User;
import com.skillbank.entity.enums.ConnectionStatus;
import com.skillbank.entity.enums.NotificationType;
import com.skillbank.entity.enums.PostVisibility;
import com.skillbank.exception.ApiException;
import com.skillbank.repository.CommentRepository;
import com.skillbank.repository.ConnectionRepository;
import com.skillbank.repository.PostLikeRepository;
import com.skillbank.repository.PostRepository;
import com.skillbank.repository.SavedPostRepository;
import com.skillbank.repository.UserRepository;
import com.skillbank.security.CurrentUser;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

@Service
public class PostService {

    private final PostRepository postRepository;
    private final CommentRepository commentRepository;
    private final PostLikeRepository postLikeRepository;
    private final SavedPostRepository savedPostRepository;
    private final ConnectionRepository connectionRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;
    private final DtoMapper mapper;
    private final CurrentUser currentUser;

    public PostService(PostRepository postRepository,
                       CommentRepository commentRepository,
                       PostLikeRepository postLikeRepository,
                       SavedPostRepository savedPostRepository,
                       ConnectionRepository connectionRepository,
                       UserRepository userRepository,
                       NotificationService notificationService,
                       DtoMapper mapper,
                       CurrentUser currentUser) {
        this.postRepository = postRepository;
        this.commentRepository = commentRepository;
        this.postLikeRepository = postLikeRepository;
        this.savedPostRepository = savedPostRepository;
        this.connectionRepository = connectionRepository;
        this.userRepository = userRepository;
        this.notificationService = notificationService;
        this.mapper = mapper;
        this.currentUser = currentUser;
    }

    @Transactional(readOnly = true)
    public PageResponse<PostDtos.PostDto> feed(int page, int size) {
        User me = currentUser.requireVerified();
        // Only accepted connections may see CONNECTIONS_ONLY posts. Following a
        // student does not grant access to those posts.
        Set<Long> network = new LinkedHashSet<>(connectionRepository.findAcceptedConnectionIds(me.getId()));
        network.remove(me.getId());
        Page<Post> posts = postRepository.findFeed(me.getId(), new ArrayList<>(network), pageRequest(page, size));
        return PageResponse.of(posts, post -> mapper.post(post, me));
    }

    @Transactional(readOnly = true)
    public PageResponse<PostDtos.PostDto> byAuthor(Long authorId, int page, int size) {
        User me = currentUser.get();
        userRepository.findById(authorId).orElseThrow(() -> ApiException.notFound("Student not found"));
        Set<Long> network = new LinkedHashSet<>(connectionRepository.findAcceptedConnectionIds(me.getId()));
        network.remove(me.getId());
        Page<Post> posts = postRepository.findVisibleByAuthorId(authorId, me.getId(),
                new ArrayList<>(network), pageRequest(page, size));
        return PageResponse.of(posts, post -> mapper.post(post, me));
    }

    @Transactional(readOnly = true)
    public PostDtos.PostDto get(Long id) {
        User me = currentUser.get();
        Post post = postRepository.findById(id).orElseThrow(() -> ApiException.notFound("Post not found"));
        if (!canView(post, me)) {
            throw ApiException.forbidden("You cannot view this post");
        }
        return mapper.post(post, me);
    }

    @Transactional
    public PostDtos.PostDto create(PostDtos.CreatePostRequest request) {
        User me = currentUser.requireVerified();
        PostVisibility visibility = parseVisibility(request.visibility());
        Post post = new Post();
        post.setAuthor(me);
        post.setContent(request.content().trim());
        post.setVisibility(visibility);
        if (request.sharedPostId() != null) {
            Post shared = postRepository.findById(request.sharedPostId())
                    .orElseThrow(() -> ApiException.notFound("Original post not found"));
            if (!canView(shared, me)) {
                throw ApiException.forbidden("You cannot share this post");
            }
            post.setSharedPost(shared);
        }
        if (request.images() != null) {
            int index = 0;
            for (String url : request.images()) {
                if (url != null && !url.isBlank()) {
                    post.getImages().add(new PostImage(post, url.trim(), index++));
                }
            }
        }
        postRepository.save(post);
        return mapper.post(post, me);
    }

    @Transactional
    public PostDtos.PostDto update(Long id, PostDtos.UpdatePostRequest request) {
        User me = currentUser.get();
        Post post = postRepository.findById(id).orElseThrow(() -> ApiException.notFound("Post not found"));
        requireOwner(post, me);
        post.setContent(request.content().trim());
        post.setVisibility(parseVisibility(request.visibility()));
        postRepository.save(post);
        return mapper.post(post, me);
    }

    @Transactional
    public void delete(Long id) {
        User me = currentUser.get();
        Post post = postRepository.findById(id).orElseThrow(() -> ApiException.notFound("Post not found"));
        if (!post.getAuthor().getId().equals(me.getId()) && !me.getRole().name().equals("ADMIN")) {
            throw ApiException.forbidden("You can only delete your own posts");
        }
        postRepository.clearSharesOf(id);
        savedPostRepository.deleteByPostId(id);
        postLikeRepository.deleteByPostId(id);
        commentRepository.deleteByPostId(id);
        postRepository.delete(post);
    }

    @Transactional
    public PostDtos.LikeResult toggleLike(Long id) {
        User me = currentUser.requireVerified();
        Post post = postRepository.findById(id).orElseThrow(() -> ApiException.notFound("Post not found"));
        if (!canView(post, me)) {
            throw ApiException.forbidden("You cannot like this post");
        }
        var existing = postLikeRepository.findByPostAndUser(post, me);
        boolean liked;
        if (existing.isPresent()) {
            postLikeRepository.delete(existing.get());
            liked = false;
        } else {
            postLikeRepository.save(new PostLike(post, me));
            liked = true;
            notificationService.notify(post.getAuthor(), me, NotificationType.POST_LIKE,
                    me.getFullName() + " liked your post", post.getId());
        }
        return new PostDtos.LikeResult(liked, postLikeRepository.countByPostId(id));
    }

    @Transactional(readOnly = true)
    public List<PostDtos.CommentDto> comments(Long postId) {
        User me = currentUser.get();
        Post post = postRepository.findById(postId).orElseThrow(() -> ApiException.notFound("Post not found"));
        if (!canView(post, me)) {
            throw ApiException.forbidden("You cannot view these comments");
        }
        return commentRepository.findByPostIdOrderByCreatedAtAsc(postId).stream()
                .map(comment -> mapper.comment(comment, me))
                .toList();
    }

    @Transactional
    public PostDtos.CommentDto addComment(Long postId, PostDtos.CommentRequest request) {
        User me = currentUser.requireVerified();
        Post post = postRepository.findById(postId).orElseThrow(() -> ApiException.notFound("Post not found"));
        if (!canView(post, me)) {
            throw ApiException.forbidden("You cannot comment on this post");
        }
        Comment comment = new Comment();
        comment.setPost(post);
        comment.setAuthor(me);
        comment.setContent(request.content().trim());
        commentRepository.save(comment);
        notificationService.notify(post.getAuthor(), me, NotificationType.POST_COMMENT,
                me.getFullName() + " commented on your post", post.getId());
        return mapper.comment(comment, me);
    }

    @Transactional
    public PostDtos.CommentDto updateComment(Long commentId, PostDtos.CommentRequest request) {
        User me = currentUser.get();
        Comment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> ApiException.notFound("Comment not found"));
        if (!comment.getAuthor().getId().equals(me.getId())) {
            throw ApiException.forbidden("You can only edit your own comments");
        }
        comment.setContent(request.content().trim());
        commentRepository.save(comment);
        return mapper.comment(comment, me);
    }

    @Transactional
    public void deleteComment(Long commentId) {
        User me = currentUser.get();
        Comment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> ApiException.notFound("Comment not found"));
        boolean isPostAuthor = comment.getPost().getAuthor().getId().equals(me.getId());
        if (!comment.getAuthor().getId().equals(me.getId()) && !isPostAuthor && !me.getRole().name().equals("ADMIN")) {
            throw ApiException.forbidden("You can only delete your own comments");
        }
        commentRepository.delete(comment);
    }

    @Transactional
    public void save(Long postId) {
        User me = currentUser.get();
        Post post = postRepository.findById(postId).orElseThrow(() -> ApiException.notFound("Post not found"));
        if (!canView(post, me)) {
            throw ApiException.forbidden("You cannot save this post");
        }
        if (savedPostRepository.existsByPostIdAndUserId(postId, me.getId())) {
            return;
        }
        savedPostRepository.save(new SavedPost(post, me));
    }

    @Transactional
    public void unsave(Long postId) {
        User me = currentUser.get();
        savedPostRepository.findByPostIdAndUserId(postId, me.getId()).ifPresent(savedPostRepository::delete);
    }

    @Transactional(readOnly = true)
    public PageResponse<PostDtos.PostDto> saved(int page, int size) {
        User me = currentUser.get();
        Set<Long> network = new LinkedHashSet<>(connectionRepository.findAcceptedConnectionIds(me.getId()));
        network.remove(me.getId());
        return PageResponse.of(savedPostRepository.findVisibleForUser(me.getId(), new ArrayList<>(network),
                        pageRequest(page, size)),
                savedPost -> mapper.post(savedPost.getPost(), me));
    }

    @Transactional(readOnly = true)
    public PageResponse<PostDtos.PostDto> search(String query, int page, int size) {
        User me = currentUser.get();
        return PageResponse.of(postRepository.search(query == null ? "" : query, me.getId(), pageRequest(page, size)),
                post -> mapper.post(post, me));
    }

    public boolean canView(Post post, User viewer) {
        if (post.getVisibility() == PostVisibility.PUBLIC) {
            return true;
        }
        if (post.getAuthor().getId().equals(viewer.getId())) {
            return true;
        }
        if (viewer.getRole().name().equals("ADMIN")) {
            return true;
        }
        if (post.getVisibility() == PostVisibility.PRIVATE) {
            return false;
        }
        return connectionRepository.findBetween(viewer.getId(), post.getAuthor().getId())
                .map(connection -> connection.getStatus() == ConnectionStatus.ACCEPTED)
                .orElse(false);
    }

    private PageRequest pageRequest(int page, int size) {
        return PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 50),
                Sort.by(Sort.Direction.DESC, "createdAt"));
    }

    private void requireOwner(Post post, User user) {
        if (!post.getAuthor().getId().equals(user.getId())) {
            throw ApiException.forbidden("You can only edit your own posts");
        }
    }

    private PostVisibility parseVisibility(String value) {
        if (value == null || value.isBlank()) {
            return PostVisibility.PUBLIC;
        }
        try {
            return PostVisibility.valueOf(value.toUpperCase());
        } catch (IllegalArgumentException e) {
            throw ApiException.badRequest("Visibility must be PUBLIC, CONNECTIONS_ONLY or PRIVATE");
        }
    }
}
