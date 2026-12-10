package com.skillbank.controller;

import com.skillbank.dto.CommunityDtos;
import com.skillbank.dto.PageResponse;
import com.skillbank.dto.PostDtos;
import com.skillbank.dto.ProjectDtos;
import com.skillbank.dto.UserDtos;
import com.skillbank.service.SearchService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/search")
public class SearchController {

    private final SearchService searchService;

    public SearchController(SearchService searchService) {
        this.searchService = searchService;
    }

    @GetMapping("/students")
    public PageResponse<UserDtos.StudentCard> students(@RequestParam(defaultValue = "") String q,
                                                       @RequestParam(defaultValue = "") String university,
                                                       @RequestParam(defaultValue = "") String department,
                                                       @RequestParam(defaultValue = "0") int page,
                                                       @RequestParam(defaultValue = "12") int size) {
        return searchService.students(q, university, department, page, size);
    }

    @GetMapping("/posts")
    public PageResponse<PostDtos.PostDto> posts(@RequestParam(defaultValue = "") String q,
                                                @RequestParam(defaultValue = "0") int page,
                                                @RequestParam(defaultValue = "10") int size) {
        return searchService.posts(q, page, size);
    }

    @GetMapping("/communities")
    public PageResponse<CommunityDtos.CommunityDto> communities(@RequestParam(defaultValue = "") String q,
                                                                @RequestParam(defaultValue = "0") int page,
                                                                @RequestParam(defaultValue = "12") int size) {
        return searchService.communities(q, page, size);
    }

    @GetMapping("/projects")
    public PageResponse<ProjectDtos.ProjectDto> projects(@RequestParam(defaultValue = "") String q,
                                                         @RequestParam(defaultValue = "0") int page,
                                                         @RequestParam(defaultValue = "10") int size) {
        return searchService.projects(q, page, size);
    }
}
