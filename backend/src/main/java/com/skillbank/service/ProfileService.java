package com.skillbank.service;

import com.skillbank.dto.SkillDtos;
import com.skillbank.dto.UserDtos;
import com.skillbank.entity.Skill;
import com.skillbank.entity.StudentProfile;
import com.skillbank.entity.StudentSkill;
import com.skillbank.entity.University;
import com.skillbank.entity.User;
import com.skillbank.entity.enums.AccountStatus;
import com.skillbank.entity.enums.SkillType;
import com.skillbank.exception.ApiException;
import com.skillbank.repository.SkillRepository;
import com.skillbank.repository.StudentProfileRepository;
import com.skillbank.repository.StudentSkillRepository;
import com.skillbank.repository.UniversityRepository;
import com.skillbank.repository.UserRepository;
import com.skillbank.security.CurrentUser;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class ProfileService {

    private final UserRepository userRepository;
    private final StudentProfileRepository profileRepository;
    private final UniversityRepository universityRepository;
    private final SkillRepository skillRepository;
    private final StudentSkillRepository studentSkillRepository;
    private final DtoMapper mapper;
    private final CurrentUser currentUser;

    public ProfileService(UserRepository userRepository,
                          StudentProfileRepository profileRepository,
                          UniversityRepository universityRepository,
                          SkillRepository skillRepository,
                          StudentSkillRepository studentSkillRepository,
                          DtoMapper mapper,
                          CurrentUser currentUser) {
        this.userRepository = userRepository;
        this.profileRepository = profileRepository;
        this.universityRepository = universityRepository;
        this.skillRepository = skillRepository;
        this.studentSkillRepository = studentSkillRepository;
        this.mapper = mapper;
        this.currentUser = currentUser;
    }

    @Transactional(readOnly = true)
    public UserDtos.ProfileDto get(Long userId) {
        User viewer = currentUser.get();
        User user = userRepository.findById(userId).orElseThrow(() -> ApiException.notFound("Student not found"));
        return mapper.profile(user, viewer);
    }

    @Transactional(readOnly = true)
    public UserDtos.ProfileDto me() {
        User user = currentUser.get();
        return mapper.profile(user, user);
    }

    @Transactional
    public UserDtos.ProfileDto update(UserDtos.UpdateProfileRequest request) {
        User user = currentUser.get();
        StudentProfile profile = profileRepository.findByUserId(user.getId())
                .orElseThrow(() -> ApiException.notFound("Profile not found"));
        user.setFullName(request.fullName().trim());
        userRepository.save(user);

        profile.setBio(request.bio());
        profile.setInterests(request.interests());
        profile.setAchievements(request.achievements());
        profile.setGithubUrl(cleanUrl(request.githubUrl()));
        profile.setLinkedinUrl(cleanUrl(request.linkedinUrl()));
        profile.setPortfolioUrl(cleanUrl(request.portfolioUrl()));
        profile.setProfilePicture(request.profilePicture());
        profile.setCoverImage(request.coverImage());
        if (request.department() != null && !request.department().isBlank()) {
            profile.setDepartment(request.department().trim());
        }
        if (request.semester() != null) {
            profile.setSemester(request.semester());
        }
        if (request.university() != null && !request.university().isBlank()) {
            String requestedUniversity = request.university().trim();
            if (user.getStatus() == AccountStatus.VERIFIED
                    && !requestedUniversity.equalsIgnoreCase(profile.getUniversity().getName())) {
                throw ApiException.badRequest("A verified account cannot change its university. Contact the admin.");
            }
            University university = universityRepository.findByNameIgnoreCase(requestedUniversity)
                    .orElseGet(() -> universityRepository.save(new University(requestedUniversity, null, null)));
            profile.setUniversity(university);
        }
        profileRepository.save(profile);
        return mapper.profile(user, user);
    }

    @Transactional
    public UserDtos.ProfileDto addSkill(UserDtos.SkillRequest request) {
        User user = currentUser.get();
        StudentProfile profile = profileRepository.findByUserId(user.getId())
                .orElseThrow(() -> ApiException.notFound("Profile not found"));
        SkillType type;
        try {
            type = SkillType.valueOf(request.type().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw ApiException.badRequest("Skill type must be TEACH or LEARN");
        }
        String name = request.name().trim();
        Skill skill = skillRepository.findByNameIgnoreCase(name)
                .orElseGet(() -> skillRepository.save(new Skill(name)));
        if (studentSkillRepository.existsByProfileAndSkillAndType(profile, skill, type)) {
            throw ApiException.conflict("This skill is already in your list");
        }
        studentSkillRepository.save(new StudentSkill(profile, skill, type));
        return mapper.profile(user, user);
    }

    @Transactional
    public UserDtos.ProfileDto removeSkill(Long skillId, String typeName) {
        User user = currentUser.get();
        StudentProfile profile = profileRepository.findByUserId(user.getId())
                .orElseThrow(() -> ApiException.notFound("Profile not found"));
        SkillType type;
        try {
            type = SkillType.valueOf(typeName.toUpperCase());
        } catch (IllegalArgumentException e) {
            throw ApiException.badRequest("Skill type must be TEACH or LEARN");
        }
        StudentSkill studentSkill = studentSkillRepository
                .findByProfileAndSkillAndType(profile, skillRepository.findById(skillId)
                        .orElseThrow(() -> ApiException.notFound("Skill not found")), type)
                .orElseThrow(() -> ApiException.notFound("This skill is not on your profile"));
        studentSkillRepository.delete(studentSkill);
        return mapper.profile(user, user);
    }

    @Transactional(readOnly = true)
    public List<SkillDtos.SkillSuggestion> skillCatalogue(String query) {
        return skillRepository.findByNameContainingIgnoreCaseOrderByNameAsc(query == null ? "" : query).stream()
                .limit(30)
                .map(skill -> new SkillDtos.SkillSuggestion(skill.getId(), skill.getName(), 0, 0))
                .toList();
    }

    private String cleanUrl(String url) {
        if (url == null || url.isBlank()) {
            return null;
        }
        String trimmed = url.trim();
        if (!trimmed.startsWith("http://") && !trimmed.startsWith("https://")) {
            throw ApiException.badRequest("Profile links must start with http:// or https://");
        }
        return trimmed;
    }
}
