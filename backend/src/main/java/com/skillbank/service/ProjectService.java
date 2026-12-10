package com.skillbank.service;

import com.skillbank.dto.PageResponse;
import com.skillbank.dto.ProjectDtos;
import com.skillbank.entity.Project;
import com.skillbank.entity.ProjectApplication;
import com.skillbank.entity.ProjectMember;
import com.skillbank.entity.ProjectSkill;
import com.skillbank.entity.Skill;
import com.skillbank.entity.User;
import com.skillbank.entity.enums.ApplicationStatus;
import com.skillbank.entity.enums.NotificationType;
import com.skillbank.entity.enums.ProjectStatus;
import com.skillbank.exception.ApiException;
import com.skillbank.repository.ProjectApplicationRepository;
import com.skillbank.repository.ProjectMemberRepository;
import com.skillbank.repository.ProjectRepository;
import com.skillbank.repository.SkillRepository;
import com.skillbank.security.CurrentUser;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class ProjectService {

    private final ProjectRepository projectRepository;
    private final ProjectMemberRepository memberRepository;
    private final ProjectApplicationRepository applicationRepository;
    private final SkillRepository skillRepository;
    private final NotificationService notificationService;
    private final DtoMapper mapper;
    private final CurrentUser currentUser;

    public ProjectService(ProjectRepository projectRepository,
                          ProjectMemberRepository memberRepository,
                          ProjectApplicationRepository applicationRepository,
                          SkillRepository skillRepository,
                          NotificationService notificationService,
                          DtoMapper mapper,
                          CurrentUser currentUser) {
        this.projectRepository = projectRepository;
        this.memberRepository = memberRepository;
        this.applicationRepository = applicationRepository;
        this.skillRepository = skillRepository;
        this.notificationService = notificationService;
        this.mapper = mapper;
        this.currentUser = currentUser;
    }

    @Transactional(readOnly = true)
    public PageResponse<ProjectDtos.ProjectDto> list(String query, String status, int page, int size) {
        User me = currentUser.requireVerified();
        ProjectStatus projectStatus = null;
        if (status != null && !status.isBlank()) {
            try {
                projectStatus = ProjectStatus.valueOf(status.toUpperCase());
            } catch (IllegalArgumentException e) {
                throw ApiException.badRequest("Unknown project status");
            }
        }
        Page<Project> projects = projectRepository.search(query == null ? "" : query, projectStatus, pageable(page, size));
        return PageResponse.of(projects, project -> mapper.project(project, me));
    }

    @Transactional(readOnly = true)
    public PageResponse<ProjectDtos.ProjectDto> mine(int page, int size) {
        User me = currentUser.get();
        return PageResponse.of(projectRepository.findMine(me.getId(), pageable(page, size)),
                project -> mapper.project(project, me));
    }

    @Transactional(readOnly = true)
    public ProjectDtos.ProjectDto detail(Long id) {
        User me = currentUser.get();
        return mapper.project(project(id), me);
    }

    @Transactional
    public ProjectDtos.ProjectDto create(ProjectDtos.CreateProjectRequest request) {
        User me = currentUser.requireVerified();
        Project project = new Project();
        project.setOwner(me);
        project.setTitle(request.title().trim());
        project.setDescription(request.description().trim());
        project.setTeamSize(request.teamSize());
        project.setDeadline(request.deadline());
        if (request.requiredSkills() != null) {
            request.requiredSkills().stream()
                    .filter(name -> name != null && !name.isBlank())
                    .distinct()
                    .limit(10)
                    .forEach(name -> {
                        Skill skill = skillRepository.findByNameIgnoreCase(name.trim())
                                .orElseGet(() -> skillRepository.save(new Skill(name.trim())));
                        project.getRequiredSkills().add(new ProjectSkill(project, skill));
                    });
        }
        projectRepository.save(project);
        memberRepository.save(new ProjectMember(project, me, "OWNER"));
        return mapper.project(project, me);
    }

    @Transactional
    public void delete(Long id) {
        User me = currentUser.get();
        Project project = project(id);
        if (!project.getOwner().getId().equals(me.getId()) && !me.getRole().name().equals("ADMIN")) {
            throw ApiException.forbidden("Only the project owner can delete this project");
        }
        applicationRepository.deleteByProjectId(id);
        memberRepository.deleteByProjectId(id);
        projectRepository.delete(project);
    }

    @Transactional
    public ProjectDtos.ProjectDto updateStatus(Long id, String statusName) {
        User me = currentUser.get();
        Project project = project(id);
        if (!project.getOwner().getId().equals(me.getId())) {
            throw ApiException.forbidden("Only the project owner can change the status");
        }
        ProjectStatus status;
        try {
            status = ProjectStatus.valueOf(statusName.toUpperCase());
        } catch (IllegalArgumentException e) {
            throw ApiException.badRequest("Unknown project status");
        }
        if (project.getStatus() == ProjectStatus.CANCELLED) {
            throw ApiException.badRequest("A cancelled project cannot change status");
        }
        project.setStatus(status);
        projectRepository.save(project);
        return mapper.project(project, me);
    }

    @Transactional
    public ProjectDtos.ApplicationDto apply(Long id, ProjectDtos.ApplyRequest request) {
        User me = currentUser.requireVerified();
        Project project = project(id);
        if (project.getOwner().getId().equals(me.getId())) {
            throw ApiException.badRequest("You cannot apply to your own project");
        }
        if (project.getStatus() != ProjectStatus.OPEN) {
            throw ApiException.badRequest("This project is not accepting applications");
        }
        if (memberRepository.existsByProjectIdAndUserId(id, me.getId())) {
            throw ApiException.conflict("You are already a member of this project");
        }
        var existing = applicationRepository.findByProjectIdAndApplicantId(id, me.getId());
        if (existing.isPresent()) {
            if (existing.get().getStatus() == ApplicationStatus.PENDING) {
                throw ApiException.conflict("Your application is already pending");
            }
            throw ApiException.conflict("You already applied to this project");
        }
        ProjectApplication application = new ProjectApplication();
        application.setProject(project);
        application.setApplicant(me);
        application.setMessage(request.message());
        applicationRepository.save(application);
        notificationService.notify(project.getOwner(), me, NotificationType.PROJECT_APPLICATION,
                me.getFullName() + " applied to join " + project.getTitle(), project.getId());
        return mapper.application(application);
    }

    @Transactional
    public ProjectDtos.ApplicationDto decide(Long projectId, Long applicationId, boolean accept) {
        User me = currentUser.get();
        Project project = project(projectId);
        if (!project.getOwner().getId().equals(me.getId())) {
            throw ApiException.forbidden("Only the project owner can manage applications");
        }
        ProjectApplication application = applicationRepository.findById(applicationId)
                .orElseThrow(() -> ApiException.notFound("Application not found"));
        if (!application.getProject().getId().equals(projectId)) {
            throw ApiException.badRequest("Application does not belong to this project");
        }
        if (application.getStatus() != ApplicationStatus.PENDING) {
            throw ApiException.badRequest("This application is already decided");
        }
        if (accept) {
            long members = memberRepository.countByProjectId(projectId);
            if (members >= project.getTeamSize()) {
                throw ApiException.badRequest("The project team is already full");
            }
            if (!memberRepository.existsByProjectIdAndUserId(projectId, application.getApplicant().getId())) {
                memberRepository.save(new ProjectMember(project, application.getApplicant(), "MEMBER"));
            }
            application.setStatus(ApplicationStatus.ACCEPTED);
            notificationService.notify(application.getApplicant(), me, NotificationType.PROJECT_APPLICATION_ACCEPTED,
                    "You joined the project " + project.getTitle(), project.getId());
        } else {
            application.setStatus(ApplicationStatus.REJECTED);
        }
        applicationRepository.save(application);
        if (project.getStatus() == ProjectStatus.OPEN && memberRepository.countByProjectId(projectId) >= project.getTeamSize()) {
            project.setStatus(ProjectStatus.IN_PROGRESS);
            projectRepository.save(project);
        }
        return mapper.application(application);
    }

    @Transactional
    public void removeMember(Long projectId, Long userId) {
        User me = currentUser.get();
        Project project = project(projectId);
        if (!project.getOwner().getId().equals(me.getId()) && !me.getRole().name().equals("ADMIN")) {
            throw ApiException.forbidden("Only the project owner can manage members");
        }
        if (project.getOwner().getId().equals(userId)) {
            throw ApiException.badRequest("The project owner cannot be removed");
        }
        ProjectMember member = memberRepository.findByProjectIdAndUserId(projectId, userId)
                .orElseThrow(() -> ApiException.notFound("This student is not a project member"));
        memberRepository.delete(member);
    }

    private Project project(Long id) {
        return projectRepository.findById(id).orElseThrow(() -> ApiException.notFound("Project not found"));
    }

    private Pageable pageable(int page, int size) {
        return PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 50),
                Sort.by(Sort.Direction.DESC, "createdAt"));
    }
}
