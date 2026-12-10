package com.skillbank.service;

import com.skillbank.dto.NetworkDtos;
import com.skillbank.dto.UserDtos;
import com.skillbank.entity.Connection;
import com.skillbank.entity.Follow;
import com.skillbank.entity.StudentProfile;
import com.skillbank.entity.User;
import com.skillbank.entity.enums.AccountStatus;
import com.skillbank.entity.enums.ConnectionStatus;
import com.skillbank.entity.enums.NotificationType;
import com.skillbank.exception.ApiException;
import com.skillbank.repository.ConnectionRepository;
import com.skillbank.repository.FollowRepository;
import com.skillbank.repository.StudentProfileRepository;
import com.skillbank.repository.UserRepository;
import com.skillbank.security.CurrentUser;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Service
public class ConnectionService {

    private final ConnectionRepository connectionRepository;
    private final FollowRepository followRepository;
    private final StudentProfileRepository profileRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;
    private final DtoMapper mapper;
    private final CurrentUser currentUser;

    public ConnectionService(ConnectionRepository connectionRepository,
                             FollowRepository followRepository,
                             StudentProfileRepository profileRepository,
                             UserRepository userRepository,
                             NotificationService notificationService,
                             DtoMapper mapper,
                             CurrentUser currentUser) {
        this.connectionRepository = connectionRepository;
        this.followRepository = followRepository;
        this.profileRepository = profileRepository;
        this.userRepository = userRepository;
        this.notificationService = notificationService;
        this.mapper = mapper;
        this.currentUser = currentUser;
    }

    @Transactional(readOnly = true)
    public NetworkDtos.NetworkOverview overview() {
        User me = currentUser.requireVerified();
        List<Connection> accepted = connectionRepository.findAcceptedForUser(me.getId());
        List<NetworkDtos.ConnectionDto> connections = accepted.stream()
                .map(connection -> dto(connection, me))
                .toList();
        List<NetworkDtos.ConnectionDto> incoming = connectionRepository
                .findByAddresseeIdAndStatus(me.getId(), ConnectionStatus.PENDING).stream()
                .map(connection -> dto(connection, me))
                .toList();
        List<NetworkDtos.ConnectionDto> outgoingList = connectionRepository
                .findByRequesterIdAndStatus(me.getId(), ConnectionStatus.PENDING).stream()
                .map(connection -> dto(connection, me))
                .toList();

        return new NetworkDtos.NetworkOverview(
                connections,
                incoming,
                outgoingList,
                suggestions(me),
                followRepository.findFollowingIds(me.getId()).stream()
                        .map(userRepository::findById)
                        .flatMap(java.util.Optional::stream)
                        .map(this::card)
                        .toList()
        );
    }

    @Transactional
    public NetworkDtos.ConnectionDto sendRequest(Long userId) {
        User me = currentUser.requireVerified();
        if (me.getId().equals(userId)) {
            throw ApiException.badRequest("You cannot send a connection request to yourself");
        }
        User target = userRepository.findById(userId).orElseThrow(() -> ApiException.notFound("Student not found"));
        if (target.getStatus() != AccountStatus.VERIFIED) {
            throw ApiException.badRequest("This student is not verified yet");
        }
        var existing = connectionRepository.findBetween(me.getId(), userId);
        Connection connection;
        if (existing.isPresent()) {
            connection = existing.get();
            if (connection.getStatus() == ConnectionStatus.ACCEPTED) {
                throw ApiException.conflict("You are already connected with this student");
            }
            if (connection.getStatus() == ConnectionStatus.PENDING) {
                throw ApiException.conflict("A connection request already exists");
            }
            connection.setStatus(ConnectionStatus.PENDING);
            connection.setRequester(me);
            connection.setAddressee(target);
        } else {
            connection = new Connection(me, target);
        }
        connectionRepository.save(connection);
        notificationService.notify(target, me, NotificationType.CONNECTION_REQUEST,
                me.getFullName() + " sent you a connection request", me.getId());
        return dto(connection, me);
    }

    @Transactional
    public NetworkDtos.ConnectionDto accept(Long id) {
        User me = currentUser.get();
        Connection connection = owned(connectionRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Connection request not found")), me.getId());
        if (!connection.getAddressee().getId().equals(me.getId())) {
            throw ApiException.forbidden("Only the receiver can accept this request");
        }
        if (connection.getStatus() != ConnectionStatus.PENDING) {
            throw ApiException.badRequest("This request is not pending");
        }
        connection.setStatus(ConnectionStatus.ACCEPTED);
        connectionRepository.save(connection);
        notificationService.notify(connection.getRequester(), me, NotificationType.CONNECTION_ACCEPTED,
                me.getFullName() + " accepted your connection request", me.getId());
        return dto(connection, me);
    }

    @Transactional
    public NetworkDtos.ConnectionDto reject(Long id) {
        User me = currentUser.get();
        Connection connection = connectionRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Connection request not found"));
        if (!connection.getAddressee().getId().equals(me.getId())) {
            throw ApiException.forbidden("Only the receiver can reject this request");
        }
        if (connection.getStatus() != ConnectionStatus.PENDING) {
            throw ApiException.badRequest("This request is not pending");
        }
        connection.setStatus(ConnectionStatus.REJECTED);
        connectionRepository.save(connection);
        return dto(connection, me);
    }

    @Transactional
    public void cancel(Long id) {
        User me = currentUser.get();
        Connection connection = connectionRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Connection request not found"));
        if (!connection.getRequester().getId().equals(me.getId())) {
            throw ApiException.forbidden("Only the sender can cancel this request");
        }
        if (connection.getStatus() != ConnectionStatus.PENDING) {
            throw ApiException.badRequest("Only pending requests can be cancelled");
        }
        connectionRepository.delete(connection);
    }

    @Transactional
    public void remove(Long id) {
        User me = currentUser.get();
        Connection connection = connectionRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Connection not found"));
        if (!connection.getRequester().getId().equals(me.getId())
                && !connection.getAddressee().getId().equals(me.getId())) {
            throw ApiException.forbidden("You are not part of this connection");
        }
        connectionRepository.delete(connection);
    }

    @Transactional
    public void follow(Long userId) {
        User me = currentUser.requireVerified();
        if (me.getId().equals(userId)) {
            throw ApiException.badRequest("You cannot follow yourself");
        }
        User target = userRepository.findById(userId).orElseThrow(() -> ApiException.notFound("Student not found"));
        if (followRepository.existsByFollowerIdAndFollowingId(me.getId(), target.getId())) {
            return;
        }
        followRepository.save(new Follow(me, target));
    }

    @Transactional
    public void unfollow(Long userId) {
        User me = currentUser.get();
        followRepository.findByFollowerIdAndFollowingId(me.getId(), userId).ifPresent(followRepository::delete);
    }

    @Transactional(readOnly = true)
    public List<UserDtos.StudentCard> suggestions(User viewer) {
        StudentProfile mine = profileRepository.findByUserId(viewer.getId()).orElse(null);
        Set<Long> excluded = new HashSet<>(connectionRepository.findAcceptedConnectionIds(viewer.getId()));
        excluded.add(viewer.getId());
        connectionRepository.findAll().stream()
                .filter(connection -> connection.getStatus() == ConnectionStatus.PENDING
                        && (connection.getRequester().getId().equals(viewer.getId())
                        || connection.getAddressee().getId().equals(viewer.getId())))
                .forEach(connection -> {
                    excluded.add(connection.getRequester().getId());
                    excluded.add(connection.getAddressee().getId());
                });
        List<StudentProfile> pool = new ArrayList<>();
        if (mine != null && mine.getDepartment() != null) {
            pool.addAll(profileRepository.findByDepartment(mine.getDepartment(), viewer.getId(),
                    org.springframework.data.domain.PageRequest.of(0, 20)));
        }
        if (pool.size() < 6) {
            pool.addAll(profileRepository.search("", "", "",
                    org.springframework.data.domain.PageRequest.of(0, 30)).getContent());
        }
        Set<Long> seen = new HashSet<>();
        return pool.stream()
                .filter(profile -> seen.add(profile.getUser().getId()))
                .filter(profile -> !excluded.contains(profile.getUser().getId()))
                .filter(profile -> profile.getUser().getStatus() == AccountStatus.VERIFIED)
                .limit(8)
                .map(profile -> {
                    UserDtos.StudentCard card = card(profile);
                    String reason = mine != null && mine.getDepartment() != null
                            && mine.getDepartment().equals(profile.getDepartment())
                            ? "Same department" : "From your university network";
                    return new UserDtos.StudentCard(card.id(), card.fullName(), card.profilePicture(),
                            card.university(), card.department(), card.semester(), card.headline(),
                            card.teachSkills(), "NONE", false, reason);
                })
                .toList();
    }

    private UserDtos.StudentCard card(StudentProfile profile) {
        return new UserDtos.StudentCard(
                profile.getUser().getId(),
                profile.getUser().getFullName(),
                profile.getProfilePicture(),
                profile.getUniversity().getName(),
                profile.getDepartment(),
                profile.getSemester(),
                profile.getBio(),
                mapper.skills(profile.getUser(), "TEACH").stream().map(UserDtos.SkillDto::name).limit(4).toList(),
                "NONE",
                false,
                null
        );
    }

    private UserDtos.StudentCard card(User user) {
        StudentProfile profile = profileRepository.findByUserId(user.getId()).orElse(null);
        if (profile == null) {
            return new UserDtos.StudentCard(user.getId(), user.getFullName(), null, null, null, null,
                    null, List.of(), "FOLLOWING", true, null);
        }
        return new UserDtos.StudentCard(
                user.getId(),
                user.getFullName(),
                profile.getProfilePicture(),
                profile.getUniversity().getName(),
                profile.getDepartment(),
                profile.getSemester(),
                profile.getBio(),
                mapper.skills(user, "TEACH").stream().map(UserDtos.SkillDto::name).limit(4).toList(),
                "FOLLOWING",
                true,
                null
        );
    }

    private NetworkDtos.ConnectionDto dto(Connection connection, User viewer) {
        boolean incoming = connection.getAddressee().getId().equals(viewer.getId());
        User other = incoming ? connection.getRequester() : connection.getAddressee();
        if (connection.getRequester().getId().equals(viewer.getId())) {
            other = connection.getAddressee();
        }
        return new NetworkDtos.ConnectionDto(
                connection.getId(),
                mapper.basic(other),
                connection.getStatus().name(),
                incoming,
                connection.getCreatedAt()
        );
    }

    private Connection owned(Connection connection, Long userId) {
        if (!connection.getRequester().getId().equals(userId) && !connection.getAddressee().getId().equals(userId)) {
            throw ApiException.forbidden("You are not part of this connection");
        }
        return connection;
    }
}
