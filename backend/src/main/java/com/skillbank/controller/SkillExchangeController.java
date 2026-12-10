package com.skillbank.controller;

import com.skillbank.dto.SkillDtos;
import com.skillbank.service.SkillExchangeService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/exchanges")
public class SkillExchangeController {

    private final SkillExchangeService exchangeService;

    public SkillExchangeController(SkillExchangeService exchangeService) {
        this.exchangeService = exchangeService;
    }

    @GetMapping
    public SkillDtos.ExchangeOverview overview() {
        return exchangeService.overview();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public SkillDtos.ExchangeRequestDto create(@Valid @RequestBody SkillDtos.CreateExchangeRequest request) {
        return exchangeService.create(request);
    }

    @PatchMapping("/{id}/status")
    public SkillDtos.ExchangeRequestDto updateStatus(@PathVariable Long id, @RequestBody Map<String, String> body) {
        return exchangeService.updateStatus(id, body.getOrDefault("status", ""));
    }

    @PostMapping("/{id}/review")
    public SkillDtos.ExchangeRequestDto review(@PathVariable Long id,
                                               @Valid @RequestBody SkillDtos.ReviewRequest request) {
        return exchangeService.review(id, request);
    }
}
