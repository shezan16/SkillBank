package com.skillbank.service;

import com.skillbank.dto.CommunityDtos;
import com.skillbank.dto.PageResponse;
import com.skillbank.dto.PostDtos;
import com.skillbank.dto.ProjectDtos;
import com.skillbank.dto.UserDtos;
import com.skillbank.entity.StudentProfile;
import com.skillbank.entity.User;
import com.skillbank.entity.enums.ConnectionStatus;
import com.skillbank.exception.ApiException;
import com.skillbank.repository.CommunityRepository;
import com.skillbank.repository.ConnectionRepository;
import com.skillbank.repository.FollowRepository;
import com.skillbank.repository.PostRepository;
import com.skillbank.repository.ProjectRepository;
import com.skillbank.repository.StudentProfileRepository;
import com.skillbank.security.CurrentUser;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class SearchService {

    private final StudentProfileRepository profileRepository;
    private final PostRepository postRepository;
    private final CommunityRepository communityRepository;
    private final ProjectRepository projectRepository;
    private final ConnectionRepository connectionRepository;
    private final FollowRepository followRepository;
    private final DtoMapper mapper;
    private final CurrentUser currentUser;

    public SearchService(StudentProfileRepository profileRepository,
                         PostRepository postRepository,
                         CommunityRepository communityRepository,
                         ProjectRepository projectRepository,
                         ConnectionRepository connectionRepository,
                         FollowRepository followRepository,
                         DtoMapper mapper,
                         CurrentUser currentUser) {
        this.profileRepository = profileRepository;
        this.postRepository = postRepository;
        this.communityRepository = communityRepository;
        this.projectRepository = projectRepository;
        this.connectionRepository = connectionRepository;
        this.followRepository = followRepository;
        this.mapper = mapper;
        this.currentUser = currentUser;
    }

    @Transactional(readOnly = true)
    public PageResponse<UserDtos.StudentCard> students(String query, String university, String department,
                                                       int page, int size) {
        User me = currentUser.get();
        Page<StudentProfile> results = profileRepository.search(
                query == null ? "" : query.trim(),
                university == null ? "" : university.trim(),
                department == null ? "" : department.trim(),
                pageable(page, size));
        return PageResponse.of(results, profile -> card(profile, me));
    }

    @Transactional(readOnly = true)
    public PageResponse<PostDtos.PostDto> posts(String query, int page, int size) {
        User me = currentUser.get();
        if (query == null || query.isBlank()) {
            throw ApiException.badRequest("Enter text to search posts");
        }
        return PageResponse.of(postRepository.search(query.trim(), me.getId(), pageable(page, size)),
                post -> mapper.post(post, me));
    }

    @Transactional(readOnly = true)
    public PageResponse<CommunityDtos.CommunityDto> communities(String query, int page, int size) {
        User me = currentUser.get();
        return PageResponse.of(communityRepository.search(query == null ? "" : query.trim(), pageable(page, size)),
                community -> mapper.community(community, me));
    }

    @Transactional(readOnly = true)
    public PageResponse<ProjectDtos.ProjectDto> projects(String query, int page, int size) {
        User me = currentUser.get();
        return PageResponse.of(projectRepository.search(query == null ? "" : query.trim(), null, pageable(page, size)),
                project -> mapper.project(project, me));
    }

    private UserDtos.StudentCard card(StudentProfile profile, User me) {
        boolean self = profile.getUser().getId().equals(me.getId());
        String relationship = "NONE";
        if (self) {
            relationship = "SELF";
        } else {
            var connection = connectionRepository.findBetween(me.getId(), profile.getUser().getId());
            if (connection.isPresent()) {
                relationship = connection.get().getStatus() == ConnectionStatus.ACCEPTED
                        ? "CONNECTED" : "PENDING";
            }
        }
        return new UserDtos.StudentCard(
                profile.getUser().getId(),
                profile.getUser().getFullName(),
                profile.getProfilePicture(),
                profile.getUniversity().getName(),
                profile.getDepartment(),
                profile.getSemester(),
                profile.getBio(),
                mapper.skills(profile.getUser(), "TEACH").stream().map(UserDtos.SkillDto::name).limit(4).toList(),
                relationship,
                followRepository.existsByFollowerIdAndFollowingId(me.getId(), profile.getUser().getId()),
                null
        );
    }

    private Pageable pageable(int page, int size) {
        return PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 50),
                Sort.by(Sort.Direction.DESC, "createdAt"));
    }
}
