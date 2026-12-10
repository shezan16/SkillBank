package com.skillbank.controller;

import com.skillbank.dto.PageResponse;
import com.skillbank.dto.ProjectDtos;
import com.skillbank.service.ProjectService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/projects")
public class ProjectController {

    private final ProjectService projectService;

    public ProjectController(ProjectService projectService) {
        this.projectService = projectService;
    }

    @GetMapping
    public PageResponse<ProjectDtos.ProjectDto> list(@RequestParam(defaultValue = "") String q,
                                                     @RequestParam(defaultValue = "") String status,
                                                     @RequestParam(defaultValue = "0") int page,
                                                     @RequestParam(defaultValue = "10") int size) {
        return projectService.list(q, status, page, size);
    }

    @GetMapping("/mine")
    public PageResponse<ProjectDtos.ProjectDto> mine(@RequestParam(defaultValue = "0") int page,
                                                     @RequestParam(defaultValue = "10") int size) {
        return projectService.mine(page, size);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ProjectDtos.ProjectDto create(@Valid @RequestBody ProjectDtos.CreateProjectRequest request) {
        return projectService.create(request);
    }

    @GetMapping("/{id}")
    public ProjectDtos.ProjectDto detail(@PathVariable Long id) {
        return projectService.detail(id);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        projectService.delete(id);
    }

    @PatchMapping("/{id}/status")
    public ProjectDtos.ProjectDto status(@PathVariable Long id, @RequestBody Map<String, String> body) {
        return projectService.updateStatus(id, body.getOrDefault("status", ""));
    }

    @PostMapping("/{id}/apply")
    @ResponseStatus(HttpStatus.CREATED)
    public ProjectDtos.ApplicationDto apply(@PathVariable Long id,
                                            @Valid @RequestBody ProjectDtos.ApplyRequest request) {
        return projectService.apply(id, request);
    }

    @PostMapping("/{id}/applications/{applicationId}/accept")
    public ProjectDtos.ApplicationDto accept(@PathVariable Long id, @PathVariable Long applicationId) {
        return projectService.decide(id, applicationId, true);
    }

    @PostMapping("/{id}/applications/{applicationId}/reject")
    public ProjectDtos.ApplicationDto reject(@PathVariable Long id, @PathVariable Long applicationId) {
        return projectService.decide(id, applicationId, false);
    }

    @DeleteMapping("/{id}/members/{userId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removeMember(@PathVariable Long id, @PathVariable Long userId) {
        projectService.removeMember(id, userId);
    }
}
