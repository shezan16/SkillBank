package com.skillbank.service;

import com.skillbank.dto.CommunityDtos;
import com.skillbank.dto.PageResponse;
import com.skillbank.entity.Community;
import com.skillbank.entity.CommunityMember;
import com.skillbank.entity.CommunityPost;
import com.skillbank.entity.User;
import com.skillbank.entity.enums.CommunityRole;
import com.skillbank.entity.enums.NotificationType;
import com.skillbank.exception.ApiException;
import com.skillbank.repository.CommentRepository;
import com.skillbank.repository.CommunityMemberRepository;
import com.skillbank.repository.CommunityPostRepository;
import com.skillbank.repository.CommunityRepository;
import com.skillbank.security.CurrentUser;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class CommunityService {

    private final CommunityRepository communityRepository;
    private final CommunityMemberRepository memberRepository;
    private final CommunityPostRepository communityPostRepository;
    private final NotificationService notificationService;
    private final DtoMapper mapper;
    private final CurrentUser currentUser;

    public CommunityService(CommunityRepository communityRepository,
                            CommunityMemberRepository memberRepository,
                            CommunityPostRepository communityPostRepository,
                            NotificationService notificationService,
                            DtoMapper mapper,
                            CurrentUser currentUser) {
        this.communityRepository = communityRepository;
        this.memberRepository = memberRepository;
        this.communityPostRepository = communityPostRepository;
        this.notificationService = notificationService;
        this.mapper = mapper;
        this.currentUser = currentUser;
    }

    @Transactional(readOnly = true)
    public PageResponse<CommunityDtos.CommunityDto> list(String query, boolean mine, int page, int size) {
        User me = currentUser.get();
        Page<Community> communities = mine
                ? communityRepository.findMine(me.getId(), pageable(page, size))
                : communityRepository.search(query == null ? "" : query, pageable(page, size));
        return PageResponse.of(communities, community -> mapper.community(community, me));
    }

    @Transactional
    public CommunityDtos.CommunityDto create(CommunityDtos.CreateCommunityRequest request) {
        User me = currentUser.requireVerified();
        String name = request.name().trim();
        if (communityRepository.existsByNameIgnoreCase(name)) {
            throw ApiException.conflict("A community with this name already exists");
        }
        Community community = new Community();
        community.setName(name);
        community.setDescription(request.description().trim());
        community.setCategory(request.category());
        community.setCoverImage(request.coverImage());
        community.setCreator(me);
        communityRepository.save(community);
        memberRepository.save(new CommunityMember(community, me, CommunityRole.OWNER));
        return mapper.community(community, me);
    }

    @Transactional
    public CommunityDtos.CommunityDto update(Long id, CommunityDtos.CreateCommunityRequest request) {
        User me = currentUser.get();
        Community community = communityRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Community not found"));
        requireManager(community, me);
        String name = request.name().trim();
        communityRepository.findByNameIgnoreCase(name)
                .filter(existing -> !existing.getId().equals(id))
                .ifPresent(existing -> {
                    throw ApiException.conflict("A community with this name already exists");
                });
        community.setName(name);
        community.setDescription(request.description().trim());
        community.setCategory(request.category());
        community.setCoverImage(request.coverImage());
        communityRepository.save(community);
        return mapper.community(community, me);
    }

    @Transactional
    public void delete(Long id) {
        User me = currentUser.get();
        Community community = communityRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Community not found"));
        boolean owner = community.getCreator().getId().equals(me.getId());
        if (!owner && !me.getRole().name().equals("ADMIN")) {
            throw ApiException.forbidden("Only the community owner can delete this community");
        }
        communityPostRepository.deleteByCommunityId(id);
        memberRepository.deleteAll(memberRepository.findByCommunityId(id));
        communityRepository.delete(community);
    }

    @Transactional(readOnly = true)
    public CommunityDtos.CommunityDetail detail(Long id) {
        User me = currentUser.get();
        Community community = communityRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Community not found"));
        String role = memberRepository.findByCommunityIdAndUserId(id, me.getId())
                .map(member -> member.getRole().name()).orElse(null);
        boolean canModerate = "OWNER".equals(role) || "MODERATOR".equals(role)
                || me.getRole().name().equals("ADMIN");
        List<CommunityDtos.MemberDto> members = memberRepository.findByCommunityId(id).stream()
                .map(member -> new CommunityDtos.MemberDto(
                        member.getId(), mapper.basic(member.getUser()),
                        member.getRole().name(), member.getCreatedAt()))
                .toList();
        List<CommunityDtos.CommunityPostDto> posts = communityPostRepository
                .findByCommunityIdOrderByCreatedAtDesc(id, PageRequest.of(0, 50)).stream()
                .map(post -> new CommunityDtos.CommunityPostDto(
                        post.getId(), post.getContent(), mapper.basic(post.getAuthor()),
                        post.getCreatedAt(), post.getAuthor().getId().equals(me.getId())))
                .toList();
        return new CommunityDtos.CommunityDetail(mapper.community(community, me), members, posts, canModerate);
    }

    @Transactional
    public CommunityDtos.CommunityDto join(Long id) {
        User me = currentUser.requireVerified();
        Community community = communityRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Community not found"));
        if (memberRepository.existsByCommunityIdAndUserId(id, me.getId())) {
            return mapper.community(community, me);
        }
        memberRepository.save(new CommunityMember(community, me, CommunityRole.MEMBER));
        return mapper.community(community, me);
    }

    @Transactional
    public CommunityDtos.CommunityDto leave(Long id) {
        User me = currentUser.get();
        Community community = communityRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Community not found"));
        CommunityMember member = memberRepository.findByCommunityIdAndUserId(id, me.getId())
                .orElseThrow(() -> ApiException.badRequest("You are not a member of this community"));
        if (member.getRole() == CommunityRole.OWNER && memberRepository.countByCommunityIdAndRole(id, CommunityRole.OWNER) <= 1) {
            throw ApiException.badRequest("Transfer ownership or delete the community before you leave");
        }
        memberRepository.delete(member);
        return mapper.community(community, me);
    }

    @Transactional
    public CommunityDtos.CommunityPostDto postDiscussion(Long id, CommunityDtos.DiscussionRequest request) {
        User me = currentUser.requireVerified();
        Community community = communityRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Community not found"));
        if (!memberRepository.existsByCommunityIdAndUserId(id, me.getId())) {
            throw ApiException.forbidden("Join this community to start a discussion");
        }
        CommunityPost post = new CommunityPost();
        post.setCommunity(community);
        post.setAuthor(me);
        post.setContent(request.content().trim());
        communityPostRepository.save(post);
        return new CommunityDtos.CommunityPostDto(post.getId(), post.getContent(),
                mapper.basic(me), post.getCreatedAt(), true);
    }

    @Transactional
    public void deleteDiscussion(Long postId) {
        User me = currentUser.get();
        CommunityPost post = communityPostRepository.findById(postId)
                .orElseThrow(() -> ApiException.notFound("Discussion not found"));
        boolean moderator = memberRepository.findByCommunityIdAndUserId(post.getCommunity().getId(), me.getId())
                .map(member -> member.getRole() != CommunityRole.MEMBER).orElse(false);
        if (!post.getAuthor().getId().equals(me.getId()) && !moderator && !me.getRole().name().equals("ADMIN")) {
            throw ApiException.forbidden("You cannot delete this discussion");
        }
        communityPostRepository.delete(post);
    }

    @Transactional
    public CommunityDtos.MemberDto promoteMember(Long communityId, Long userId, String role) {
        User me = currentUser.get();
        Community community = communityRepository.findById(communityId)
                .orElseThrow(() -> ApiException.notFound("Community not found"));
        if (!community.getCreator().getId().equals(me.getId())) {
            throw ApiException.forbidden("Only the community owner can change member roles");
        }
        CommunityRole target;
        try {
            target = CommunityRole.valueOf(role.toUpperCase());
        } catch (IllegalArgumentException e) {
            throw ApiException.badRequest("Role must be OWNER, MODERATOR or MEMBER");
        }
        if (target == CommunityRole.OWNER) {
            throw ApiException.badRequest("Ownership transfer is not supported in this version");
        }
        CommunityMember member = memberRepository.findByCommunityIdAndUserId(communityId, userId)
                .orElseThrow(() -> ApiException.notFound("This student is not a member"));
        if (member.getRole() == CommunityRole.OWNER) {
            throw ApiException.badRequest("You cannot change the owner role");
        }
        member.setRole(target);
        memberRepository.save(member);
        return new CommunityDtos.MemberDto(member.getId(), mapper.basic(member.getUser()),
                member.getRole().name(), member.getCreatedAt());
    }

    @Transactional
    public void removeMember(Long communityId, Long userId) {
        User me = currentUser.get();
        Community community = communityRepository.findById(communityId)
                .orElseThrow(() -> ApiException.notFound("Community not found"));
        requireManager(community, me);
        CommunityMember member = memberRepository.findByCommunityIdAndUserId(communityId, userId)
                .orElseThrow(() -> ApiException.notFound("This student is not a member"));
        if (member.getRole() == CommunityRole.OWNER) {
            throw ApiException.badRequest("The owner cannot be removed");
        }
        memberRepository.delete(member);
    }

    private void requireManager(Community community, User user) {
        if (community.getCreator().getId().equals(user.getId()) || user.getRole().name().equals("ADMIN")) {
            return;
        }
        CommunityRole role = memberRepository.findByCommunityIdAndUserId(community.getId(), user.getId())
                .map(CommunityMember::getRole).orElse(null);
        if (role != CommunityRole.MODERATOR) {
            throw ApiException.forbidden("Only the owner or a moderator can do this");
        }
    }

    private Pageable pageable(int page, int size) {
        return PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 50),
                Sort.by(Sort.Direction.DESC, "createdAt"));
    }
}
