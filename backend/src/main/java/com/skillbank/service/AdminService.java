package com.skillbank.service;

import com.skillbank.dto.AdminDtos;
import com.skillbank.dto.PageResponse;
import com.skillbank.dto.PostDtos;
import com.skillbank.dto.UserDtos;
import com.skillbank.entity.Report;
import com.skillbank.entity.StudentProfile;
import com.skillbank.entity.User;
import com.skillbank.entity.enums.AccountStatus;
import com.skillbank.entity.enums.NotificationType;
import com.skillbank.entity.enums.ProjectStatus;
import com.skillbank.entity.enums.ReportStatus;
import com.skillbank.entity.enums.Role;
import com.skillbank.exception.ApiException;
import com.skillbank.repository.CommunityRepository;
import com.skillbank.repository.ConnectionRepository;
import com.skillbank.repository.NotificationRepository;
import com.skillbank.repository.PostRepository;
import com.skillbank.repository.ProjectRepository;
import com.skillbank.repository.ReportRepository;
import com.skillbank.repository.SkillExchangeRequestRepository;
import com.skillbank.repository.StudentProfileRepository;
import com.skillbank.repository.UserRepository;
import com.skillbank.security.CurrentUser;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class AdminService {

    private final UserRepository userRepository;
    private final StudentProfileRepository profileRepository;
    private final PostRepository postRepository;
    private final CommunityRepository communityRepository;
    private final ProjectRepository projectRepository;
    private final ReportRepository reportRepository;
    private final NotificationRepository notificationRepository;
    private final ConnectionRepository connectionRepository;
    private final SkillExchangeRequestRepository exchangeRepository;
    private final NotificationService notificationService;
    private final DtoMapper mapper;
    private final CurrentUser currentUser;

    public AdminService(UserRepository userRepository,
                        StudentProfileRepository profileRepository,
                        PostRepository postRepository,
                        CommunityRepository communityRepository,
                        ProjectRepository projectRepository,
                        ReportRepository reportRepository,
                        NotificationRepository notificationRepository,
                        ConnectionRepository connectionRepository,
                        SkillExchangeRequestRepository exchangeRepository,
                        NotificationService notificationService,
                        DtoMapper mapper,
                        CurrentUser currentUser) {
        this.userRepository = userRepository;
        this.profileRepository = profileRepository;
        this.postRepository = postRepository;
        this.communityRepository = communityRepository;
        this.projectRepository = projectRepository;
        this.reportRepository = reportRepository;
        this.notificationRepository = notificationRepository;
        this.connectionRepository = connectionRepository;
        this.exchangeRepository = exchangeRepository;
        this.notificationService = notificationService;
        this.mapper = mapper;
        this.currentUser = currentUser;
    }

    @Transactional(readOnly = true)
    public AdminDtos.PlatformStats stats() {
        currentUser.get();
        return new AdminDtos.PlatformStats(
                userRepository.countByRole(Role.STUDENT),
                userRepository.countByStatus(AccountStatus.PENDING),
                userRepository.countByRoleAndStatus(Role.STUDENT, AccountStatus.VERIFIED),
                userRepository.countByStatus(AccountStatus.REJECTED),
                userRepository.countByStatus(AccountStatus.SUSPENDED),
                postRepository.count(),
                communityRepository.count(),
                projectRepository.count(),
                reportRepository.countByStatus(ReportStatus.OPEN),
                connectionRepository.count(),
                exchangeRepository.count(),
                notificationRepository.countByReadFalse()
        );
    }

    @Transactional(readOnly = true)
    public PageResponse<AdminDtos.AdminStudentRow> students(String status, int page, int size) {
        Pageable pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100),
                Sort.by(Sort.Direction.DESC, "createdAt"));
        Page<User> users;
        if (status == null || status.isBlank()) {
            users = userRepository.findByRole(Role.STUDENT, pageable);
        } else {
            try {
                users = userRepository.findByRoleAndStatus(Role.STUDENT,
                        AccountStatus.valueOf(status.toUpperCase()), pageable);
            } catch (IllegalArgumentException e) {
                throw ApiException.badRequest("Unknown account status");
            }
        }
        return PageResponse.of(users, this::row);
    }

    @Transactional
    public AdminDtos.AdminStudentRow setStatus(Long userId, AccountStatus status, String reason) {
        User admin = currentUser.get();
        User user = userRepository.findById(userId).orElseThrow(() -> ApiException.notFound("Student not found"));
        if (user.getRole() == Role.ADMIN) {
            throw ApiException.badRequest("Admin accounts cannot be changed from this screen");
        }
        if (status == AccountStatus.REJECTED && (reason == null || reason.isBlank())) {
            throw ApiException.badRequest("Give a reason when you reject a verification");
        }
        user.setStatus(status);
        user.setRejectionReason(status == AccountStatus.REJECTED ? reason : null);
        userRepository.save(user);
        String message = switch (status) {
            case VERIFIED -> "Your student account is verified. All features are now open.";
            case REJECTED -> "Your student verification was rejected: " + reason;
            case SUSPENDED -> "Your account was suspended by the platform admin.";
            default -> "Your account status changed to " + status.name();
        };
        notificationService.notifySystem(user, NotificationType.VERIFICATION_RESULT, message, userId);
        return row(user);
    }

    @Transactional(readOnly = true)
    public PageResponse<PostDtos.PostDto> posts(int page, int size) {
        User admin = currentUser.get();
        Pageable pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100),
                Sort.by(Sort.Direction.DESC, "createdAt"));
        return PageResponse.of(postRepository.findAll(pageable), post -> mapper.post(post, admin));
    }

    @Transactional(readOnly = true)
    public PageResponse<AdminDtos.AdminReportRow> reports(String status, int page, int size) {
        Pageable pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100));
        Page<Report> reports;
        if (status == null || status.isBlank()) {
            reports = reportRepository.findAllByOrderByCreatedAtDesc(pageable);
        } else {
            try {
                reports = reportRepository.findByStatusOrderByCreatedAtDesc(ReportStatus.valueOf(status.toUpperCase()), pageable);
            } catch (IllegalArgumentException e) {
                throw ApiException.badRequest("Unknown report status");
            }
        }
        return PageResponse.of(reports, report -> new AdminDtos.AdminReportRow(
                report.getId(),
                report.getTargetType().name(),
                report.getTargetId(),
                report.getReason(),
                report.getStatus().name(),
                report.getReporter().getFullName(),
                report.getCreatedAt()
        ));
    }

    @Transactional
    public void resolveReport(Long id, String status) {
        currentUser.get();
        Report report = reportRepository.findById(id).orElseThrow(() -> ApiException.notFound("Report not found"));
        try {
            report.setStatus(ReportStatus.valueOf(status.toUpperCase()));
        } catch (IllegalArgumentException e) {
            throw ApiException.badRequest("Unknown report status");
        }
        reportRepository.save(report);
    }

    @Transactional(readOnly = true)
    public List<UserDtos.BasicUser> allStudents() {
        return userRepository.findAll().stream()
                .filter(user -> user.getRole() == Role.STUDENT)
                .map(mapper::basic)
                .toList();
    }

    private AdminDtos.AdminStudentRow row(User user) {
        StudentProfile profile = profileRepository.findByUserId(user.getId()).orElse(null);
        return new AdminDtos.AdminStudentRow(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                profile != null ? profile.getUniversity().getName() : null,
                profile != null ? profile.getStudentId() : null,
                profile != null ? profile.getDepartment() : null,
                profile != null ? profile.getSemester() : null,
                user.getStatus().name(),
                user.getRole().name(),
                user.getCreatedAt()
        );
    }
}
