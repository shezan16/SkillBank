package com.skillbank.controller;

import com.skillbank.dto.NotificationDtos;
import com.skillbank.entity.Report;
import com.skillbank.entity.User;
import com.skillbank.exception.ApiException;
import com.skillbank.repository.ReportRepository;
import com.skillbank.security.CurrentUser;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/reports")
public class ReportController {

    private final ReportRepository reportRepository;
    private final CurrentUser currentUser;

    public ReportController(ReportRepository reportRepository, CurrentUser currentUser) {
        this.reportRepository = reportRepository;
        this.currentUser = currentUser;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, String> create(@Valid @RequestBody NotificationDtos.CreateReportRequest request) {
        User me = currentUser.requireVerified();
        Report report = new Report();
        report.setReporter(me);
        report.setTargetType(request.targetType());
        report.setTargetId(request.targetId());
        report.setReason(request.reason().trim());
        try {
            reportRepository.save(report);
        } catch (RuntimeException e) {
            throw ApiException.badRequest("Could not save this report");
        }
        return Map.of("message", "Thank you. The admin team will review this report.");
    }
}
