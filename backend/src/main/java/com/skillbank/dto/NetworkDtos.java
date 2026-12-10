package com.skillbank.dto;

import java.time.Instant;
import java.util.List;

public final class NetworkDtos {

    private NetworkDtos() {
    }

    public record ConnectionDto(
            Long id,
            UserDtos.BasicUser user,
            String status,
            boolean incoming,
            Instant createdAt
    ) {
    }

    public record NetworkOverview(
            List<ConnectionDto> connections,
            List<ConnectionDto> incomingRequests,
            List<ConnectionDto> outgoingRequests,
            List<UserDtos.StudentCard> suggestions,
            List<UserDtos.StudentCard> following
    ) {
    }
}
