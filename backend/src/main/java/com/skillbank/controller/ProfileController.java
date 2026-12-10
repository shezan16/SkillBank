package com.skillbank.controller;

import com.skillbank.dto.SkillDtos;
import com.skillbank.dto.UserDtos;
import com.skillbank.service.ProfileService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api")
public class ProfileController {

    private final ProfileService profileService;

    public ProfileController(ProfileService profileService) {
        this.profileService = profileService;
    }

    @GetMapping("/profile/me")
    public UserDtos.ProfileDto me() {
        return profileService.me();
    }

    @PutMapping("/profile/me")
    public UserDtos.ProfileDto update(@Valid @RequestBody UserDtos.UpdateProfileRequest request) {
        return profileService.update(request);
    }

    @GetMapping("/profiles/{userId}")
    public UserDtos.ProfileDto get(@PathVariable Long userId) {
        return profileService.get(userId);
    }

    @PostMapping("/profile/skills")
    public UserDtos.ProfileDto addSkill(@Valid @RequestBody UserDtos.SkillRequest request) {
        return profileService.addSkill(request);
    }

    @DeleteMapping("/profile/skills")
    public UserDtos.ProfileDto removeSkill(@RequestParam Long skillId, @RequestParam String type) {
        return profileService.removeSkill(skillId, type);
    }

    @GetMapping("/skills")
    public List<SkillDtos.SkillSuggestion> skills(@RequestParam(required = false) String q) {
        return profileService.skillCatalogue(q);
    }
}
