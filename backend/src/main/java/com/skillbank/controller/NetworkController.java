package com.skillbank.controller;

import com.skillbank.dto.NetworkDtos;
import com.skillbank.service.ConnectionService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/network")
public class NetworkController {

    private final ConnectionService connectionService;

    public NetworkController(ConnectionService connectionService) {
        this.connectionService = connectionService;
    }

    @GetMapping
    public NetworkDtos.NetworkOverview overview() {
        return connectionService.overview();
    }

    @PostMapping("/requests/{userId}")
    @ResponseStatus(HttpStatus.CREATED)
    public NetworkDtos.ConnectionDto send(@PathVariable Long userId) {
        return connectionService.sendRequest(userId);
    }

    @PostMapping("/requests/{id}/accept")
    public NetworkDtos.ConnectionDto accept(@PathVariable Long id) {
        return connectionService.accept(id);
    }

    @PostMapping("/requests/{id}/reject")
    public NetworkDtos.ConnectionDto reject(@PathVariable Long id) {
        return connectionService.reject(id);
    }

    @DeleteMapping("/requests/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void cancel(@PathVariable Long id) {
        connectionService.cancel(id);
    }

    @DeleteMapping("/connections/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void remove(@PathVariable Long id) {
        connectionService.remove(id);
    }

    @PostMapping("/follow/{userId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void follow(@PathVariable Long userId) {
        connectionService.follow(userId);
    }

    @DeleteMapping("/follow/{userId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void unfollow(@PathVariable Long userId) {
        connectionService.unfollow(userId);
    }
}
