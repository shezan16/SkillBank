package com.skillbank.service;

import com.skillbank.dto.AuthDtos;
import com.skillbank.dto.UserDtos;
import com.skillbank.entity.University;
import com.skillbank.entity.StudentProfile;
import com.skillbank.entity.User;
import com.skillbank.entity.enums.AccountStatus;
import com.skillbank.entity.enums.Role;
import com.skillbank.exception.ApiException;
import com.skillbank.repository.StudentProfileRepository;
import com.skillbank.repository.UniversityRepository;
import com.skillbank.repository.UserRepository;
import com.skillbank.security.CurrentUser;
import com.skillbank.security.JwtService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.HexFormat;
import java.util.UUID;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final StudentProfileRepository profileRepository;
    private final UniversityRepository universityRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final DtoMapper mapper;
    private final CurrentUser currentUser;
    private final boolean exposeResetToken;

    public AuthService(UserRepository userRepository,
                       StudentProfileRepository profileRepository,
                       UniversityRepository universityRepository,
                       PasswordEncoder passwordEncoder,
                       JwtService jwtService,
                       DtoMapper mapper,
                       CurrentUser currentUser,
                       @Value("${app.expose-reset-token:false}") boolean exposeResetToken) {
        this.userRepository = userRepository;
        this.profileRepository = profileRepository;
        this.universityRepository = universityRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.mapper = mapper;
        this.currentUser = currentUser;
        this.exposeResetToken = exposeResetToken;
    }

    @Transactional
    public AuthDtos.AuthResponse register(AuthDtos.RegisterRequest request) {
        String email = request.email().trim().toLowerCase();
        if (!request.password().equals(request.confirmPassword())) {
            throw ApiException.badRequest("Password and confirm password do not match");
        }
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw ApiException.conflict("An account with this email already exists");
        }
        University university = universityRepository.findByNameIgnoreCase(request.university().trim())
                .orElseGet(() -> universityRepository.save(new University(request.university().trim(), null, null)));
        String studentId = request.studentId().trim();
        if (profileRepository.existsByUniversityIdAndStudentId(university.getId(), studentId)) {
            throw ApiException.conflict("This student ID is already registered at this university");
        }

        User user = new User();
        user.setFullName(request.fullName().trim());
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setRole(Role.STUDENT);
        user.setStatus(AccountStatus.PENDING);
        userRepository.save(user);

        StudentProfile profile = new StudentProfile();
        profile.setUser(user);
        profile.setUniversity(university);
        profile.setStudentId(studentId);
        profile.setDepartment(request.department().trim());
        profile.setSemester(request.semester());
        profileRepository.save(profile);

        String token = jwtService.generateToken(user.getId(), user.getEmail(), user.getRole().name());
        return new AuthDtos.AuthResponse(token, mapper.profile(user, user), null);
    }

    @Transactional(readOnly = true)
    public AuthDtos.AuthResponse login(AuthDtos.LoginRequest request) {
        User user = userRepository.findByEmailIgnoreCase(request.email().trim())
                .orElseThrow(() -> ApiException.unauthorized("Email or password is incorrect"));
        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw ApiException.unauthorized("Email or password is incorrect");
        }
        if (user.getStatus() == AccountStatus.SUSPENDED) {
            throw ApiException.forbidden("This account is suspended. Contact the platform admin.");
        }
        String token = jwtService.generateToken(user.getId(), user.getEmail(), user.getRole().name());
        return new AuthDtos.AuthResponse(token, mapper.profile(user, user), null);
    }

    @Transactional(readOnly = true)
    public UserDtos.ProfileDto me() {
        User user = currentUser.get();
        return mapper.profile(user, user);
    }

    @Transactional
    public String forgotPassword(AuthDtos.ForgotPasswordRequest request) {
        User user = userRepository.findByEmailIgnoreCase(request.email().trim()).orElse(null);
        if (user == null) {
            // Do not reveal whether an account exists.
            return null;
        }
        String rawToken = UUID.randomUUID().toString();
        user.setPasswordResetToken(sha256(rawToken));
        user.setPasswordResetExpires(Instant.now().plus(1, ChronoUnit.HOURS));
        userRepository.save(user);
        return exposeResetToken ? rawToken : null;
    }

    @Transactional
    public void resetPassword(AuthDtos.ResetPasswordRequest request) {
        if (!request.password().equals(request.confirmPassword())) {
            throw ApiException.badRequest("Password and confirm password do not match");
        }
        User user = userRepository.findByPasswordResetToken(sha256(request.token()))
                .orElseThrow(() -> ApiException.badRequest("This reset link is not valid"));
        if (user.getPasswordResetExpires() == null || user.getPasswordResetExpires().isBefore(Instant.now())) {
            throw ApiException.badRequest("This reset link has expired");
        }
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setPasswordResetToken(null);
        user.setPasswordResetExpires(null);
        userRepository.save(user);
    }

    private String sha256(String value) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(digest.digest(value.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
