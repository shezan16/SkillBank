package com.skillbank.service;

import com.skillbank.dto.CommunityDtos;
import com.skillbank.dto.PostDtos;
import com.skillbank.dto.ProjectDtos;
import com.skillbank.dto.SkillDtos;
import com.skillbank.dto.UserDtos;
import com.skillbank.entity.Comment;
import com.skillbank.entity.Community;
import com.skillbank.entity.Project;
import com.skillbank.entity.ProjectApplication;
import com.skillbank.entity.ProjectMember;
import com.skillbank.entity.Post;
import com.skillbank.entity.PostImage;
import com.skillbank.entity.StudentProfile;
import com.skillbank.entity.StudentSkill;
import com.skillbank.entity.User;
import com.skillbank.entity.enums.ConnectionStatus;
import com.skillbank.repository.CommentRepository;
import com.skillbank.repository.CommunityMemberRepository;
import com.skillbank.repository.ConnectionRepository;
import com.skillbank.repository.FollowRepository;
import com.skillbank.repository.PostLikeRepository;
import com.skillbank.repository.PostRepository;
import com.skillbank.repository.ProjectApplicationRepository;
import com.skillbank.repository.ProjectMemberRepository;
import com.skillbank.repository.SavedPostRepository;
import com.skillbank.repository.StudentProfileRepository;
import com.skillbank.repository.StudentSkillRepository;
import org.springframework.stereotype.Component;

import java.util.Comparator;
import java.util.List;
import java.util.Optional;

@Component
public class DtoMapper {

    private final StudentProfileRepository profileRepository;
    private final StudentSkillRepository studentSkillRepository;
    private final PostLikeRepository postLikeRepository;
    private final PostRepository postRepository;
    private final SavedPostRepository savedPostRepository;
    private final CommentRepository commentRepository;
    private final ConnectionRepository connectionRepository;
    private final FollowRepository followRepository;
    private final CommunityMemberRepository communityMemberRepository;
    private final ProjectMemberRepository projectMemberRepository;
    private final ProjectApplicationRepository projectApplicationRepository;

    public DtoMapper(StudentProfileRepository profileRepository,
                     StudentSkillRepository studentSkillRepository,
                     PostLikeRepository postLikeRepository,
                     PostRepository postRepository,
                     SavedPostRepository savedPostRepository,
                     CommentRepository commentRepository,
                     ConnectionRepository connectionRepository,
                     FollowRepository followRepository,
                     CommunityMemberRepository communityMemberRepository,
                     ProjectMemberRepository projectMemberRepository,
                     ProjectApplicationRepository projectApplicationRepository) {
        this.profileRepository = profileRepository;
        this.studentSkillRepository = studentSkillRepository;
        this.postLikeRepository = postLikeRepository;
        this.postRepository = postRepository;
        this.savedPostRepository = savedPostRepository;
        this.commentRepository = commentRepository;
        this.connectionRepository = connectionRepository;
        this.followRepository = followRepository;
        this.communityMemberRepository = communityMemberRepository;
        this.projectMemberRepository = projectMemberRepository;
        this.projectApplicationRepository = projectApplicationRepository;
    }

    public StudentProfile profileOf(User user) {
        return profileRepository.findByUserId(user.getId()).orElse(null);
    }

    public UserDtos.BasicUser basic(User user) {
        if (user == null) {
            return null;
        }
        StudentProfile profile = profileOf(user);
        return new UserDtos.BasicUser(
                user.getId(),
                user.getFullName(),
                profile != null ? profile.getProfilePicture() : null,
                profile != null ? profile.getUniversity().getName() : null,
                profile != null ? profile.getDepartment() : null,
                profile != null ? profile.getSemester() : null
        );
    }

    public List<UserDtos.SkillDto> skills(User user, String type) {
        StudentProfile profile = profileOf(user);
        if (profile == null) {
            return List.of();
        }
        return studentSkillRepository.findByProfileId(profile.getId()).stream()
                .filter(skill -> type == null || skill.getType().name().equals(type))
                .sorted(Comparator.comparing(skill -> skill.getSkill().getName()))
                .map(skill -> new UserDtos.SkillDto(skill.getSkill().getId(), skill.getSkill().getName(), skill.getType().name()))
                .toList();
    }

    public UserDtos.ProfileDto profile(User user, User viewer) {
        StudentProfile profile = profileOf(user);
        boolean self = viewer != null && viewer.getId().equals(user.getId());
        boolean connected = false;
        boolean pending = false;
        boolean following = false;
        if (!self && viewer != null) {
            Optional<com.skillbank.entity.Connection> connection =
                    connectionRepository.findBetween(viewer.getId(), user.getId());
            connected = connection.map(c -> c.getStatus() == ConnectionStatus.ACCEPTED).orElse(false);
            pending = connection.map(c -> c.getStatus() == ConnectionStatus.PENDING).orElse(false);
            following = followRepository.existsByFollowerIdAndFollowingId(viewer.getId(), user.getId());
        }
        return new UserDtos.ProfileDto(
                user.getId(),
                user.getFullName(),
                self || (viewer != null && viewer.getRole().name().equals("ADMIN")) ? user.getEmail() : null,
                user.getRole().name(),
                user.getStatus(),
                self ? user.getRejectionReason() : null,
                profile != null ? profile.getStudentId() : null,
                profile != null ? profile.getUniversity().getName() : null,
                profile != null ? profile.getDepartment() : null,
                profile != null ? profile.getSemester() : null,
                profile != null ? profile.getBio() : null,
                profile != null ? profile.getInterests() : null,
                profile != null ? profile.getAchievements() : null,
                profile != null ? profile.getProfilePicture() : null,
                profile != null ? profile.getCoverImage() : null,
                profile != null ? profile.getGithubUrl() : null,
                profile != null ? profile.getLinkedinUrl() : null,
                profile != null ? profile.getPortfolioUrl() : null,
                skills(user, "TEACH"),
                skills(user, "LEARN"),
                user.getId() == null ? 0 : connectionRepository.findAcceptedConnectionIds(user.getId()).size(),
                postRepository.countByAuthorId(user.getId()),
                followRepository.countByFollowingId(user.getId()),
                connected,
                pending,
                following,
                self,
                user.getCreatedAt()
        );
    }

    public PostDtos.PostDto post(Post post, User viewer) {
        List<String> images = post.getImages().stream()
                .sorted(Comparator.comparing(PostImage::getSortOrder))
                .map(PostImage::getUrl)
                .toList();
        Post shared = post.getSharedPost();
        Community community = post.getCommunity();
        return new PostDtos.PostDto(
                post.getId(),
                post.getContent(),
                post.getVisibility().name(),
                post.getCreatedAt(),
                post.getUpdatedAt(),
                basic(post.getAuthor()),
                images,
                postLikeRepository.countByPostId(post.getId()),
                (int) commentRepository.countByPostId(post.getId()),
                viewer != null && postLikeRepository.existsByPostIdAndUserId(post.getId(), viewer.getId()),
                viewer != null && post.getAuthor().getId().equals(viewer.getId()),
                viewer != null && savedPostRepository.existsByPostIdAndUserId(post.getId(), viewer.getId()),
                shared != null ? post(shared, viewer) : null,
                community != null ? community.getId() : null,
                community != null ? community.getName() : null
        );
    }

    public PostDtos.CommentDto comment(Comment comment, User viewer) {
        return new PostDtos.CommentDto(
                comment.getId(),
                comment.getContent(),
                comment.getCreatedAt(),
                basic(comment.getAuthor()),
                viewer != null && comment.getAuthor().getId().equals(viewer.getId())
        );
    }

    public CommunityDtos.CommunityDto community(Community community, User viewer) {
        String role = viewer == null ? null : communityMemberRepository
                .findByCommunityIdAndUserId(community.getId(), viewer.getId())
                .map(member -> member.getRole().name())
                .orElse(null);
        return new CommunityDtos.CommunityDto(
                community.getId(),
                community.getName(),
                community.getDescription(),
                community.getCategory(),
                community.getCoverImage(),
                basic(community.getCreator()),
                communityMemberRepository.countByCommunityId(community.getId()),
                role,
                role != null,
                community.getCreatedAt()
        );
    }

    public ProjectDtos.ProjectDto project(Project project, User viewer) {
        boolean ownerView = viewer != null && project.getOwner().getId().equals(viewer.getId());
        boolean memberView = viewer != null && projectMemberRepository.existsByProjectIdAndUserId(project.getId(), viewer.getId());
        List<ProjectDtos.ProjectMemberDto> members = projectMemberRepository.findByProjectId(project.getId()).stream()
                .map(member -> new ProjectDtos.ProjectMemberDto(
                        member.getId(), basic(member.getUser()), member.getRole(), member.getCreatedAt()))
                .toList();
        List<ProjectDtos.ApplicationDto> applications = ownerView
                ? projectApplicationRepository.findByProjectIdOrderByCreatedAtDesc(project.getId()).stream()
                    .map(this::application).toList()
                : List.of();
        String myApplication = viewer == null ? null
                : projectApplicationRepository.findByProjectIdAndApplicantId(project.getId(), viewer.getId())
                    .map(application -> application.getStatus().name()).orElse(null);
        return new ProjectDtos.ProjectDto(
                project.getId(),
                project.getTitle(),
                project.getDescription(),
                project.getTeamSize(),
                project.getDeadline(),
                project.getStatus().name(),
                basic(project.getOwner()),
                project.getRequiredSkills().stream()
                        .map(required -> required.getSkill().getName())
                        .sorted()
                        .toList(),
                projectMemberRepository.countByProjectId(project.getId()),
                members,
                applications,
                myApplication,
                ownerView,
                memberView,
                project.getCreatedAt()
        );
    }

    public ProjectDtos.ApplicationDto application(ProjectApplication application) {
        return new ProjectDtos.ApplicationDto(
                application.getId(),
                basic(application.getApplicant()),
                application.getMessage(),
                application.getStatus().name(),
                application.getCreatedAt()
        );
    }

    public SkillDtos.SkillMatch match(UserDtos.StudentCard card,
                                     List<String> canTeachYou,
                                     List<String> youCanTeach) {
        return new SkillDtos.SkillMatch(card, canTeachYou, youCanTeach);
    }

    public List<StudentSkill> skillsOf(User user) {
        StudentProfile profile = profileOf(user);
        return profile == null ? List.of() : studentSkillRepository.findByProfileId(profile.getId());
    }
}
