package com.skillbank.controller;

import com.skillbank.dto.AdminDtos;
import com.skillbank.dto.CommunityDtos;
import com.skillbank.dto.PageResponse;
import com.skillbank.dto.PostDtos;
import com.skillbank.entity.enums.AccountStatus;
import com.skillbank.entity.enums.ReportStatus;
import com.skillbank.exception.ApiException;
import com.skillbank.service.AdminService;
import com.skillbank.service.CommunityService;
import com.skillbank.service.PostService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final AdminService adminService;
    private final PostService postService;
    private final CommunityService communityService;

    public AdminController(AdminService adminService, PostService postService, CommunityService communityService) {
        this.adminService = adminService;
        this.postService = postService;
        this.communityService = communityService;
    }

    @GetMapping("/stats")
    public AdminDtos.PlatformStats stats() {
        return adminService.stats();
    }

    @GetMapping("/students")
    public PageResponse<AdminDtos.AdminStudentRow> students(@RequestParam(defaultValue = "") String status,
                                                            @RequestParam(defaultValue = "0") int page,
                                                            @RequestParam(defaultValue = "20") int size) {
        return adminService.students(status, page, size);
    }

    @PatchMapping("/students/{id}/status")
    public AdminDtos.AdminStudentRow setStatus(@PathVariable Long id,
                                               @RequestBody Map<String, String> body) {
        AccountStatus status;
        try {
            status = AccountStatus.valueOf(body.getOrDefault("status", "").toUpperCase());
        } catch (IllegalArgumentException e) {
            throw ApiException.badRequest("Status must be VERIFIED, REJECTED, SUSPENDED or PENDING");
        }
        return adminService.setStatus(id, status, body.get("reason"));
    }

    @GetMapping("/posts")
    public PageResponse<PostDtos.PostDto> posts(@RequestParam(defaultValue = "0") int page,
                                                @RequestParam(defaultValue = "20") int size) {
        return adminService.posts(page, size);
    }

    @DeleteMapping("/posts/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deletePost(@PathVariable Long id) {
        postService.delete(id);
    }

    @GetMapping("/communities")
    public PageResponse<CommunityDtos.CommunityDto> communities(@RequestParam(defaultValue = "0") int page,
                                                                @RequestParam(defaultValue = "20") int size) {
        return communityService.list("", false, page, size);
    }

    @DeleteMapping("/communities/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteCommunity(@PathVariable Long id) {
        communityService.delete(id);
    }

    @GetMapping("/reports")
    public PageResponse<AdminDtos.AdminReportRow> reports(@RequestParam(defaultValue = "") String status,
                                                          @RequestParam(defaultValue = "0") int page,
                                                          @RequestParam(defaultValue = "20") int size) {
        return adminService.reports(status, page, size);
    }

    @PatchMapping("/reports/{id}")
    public Map<String, String> resolve(@PathVariable Long id, @RequestBody Map<String, String> body) {
        String status = body.getOrDefault("status", ReportStatus.RESOLVED.name());
        adminService.resolveReport(id, status);
        return Map.of("message", "Report updated");
    }
}
