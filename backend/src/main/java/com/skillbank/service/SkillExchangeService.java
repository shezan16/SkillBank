package com.skillbank.service;

import com.skillbank.dto.SkillDtos;
import com.skillbank.dto.UserDtos;
import com.skillbank.entity.Skill;
import com.skillbank.entity.SkillExchangeRequest;
import com.skillbank.entity.StudentProfile;
import com.skillbank.entity.StudentSkill;
import com.skillbank.entity.User;
import com.skillbank.entity.enums.AccountStatus;
import com.skillbank.entity.enums.ExchangeStatus;
import com.skillbank.entity.enums.NotificationType;
import com.skillbank.entity.enums.SkillType;
import com.skillbank.exception.ApiException;
import com.skillbank.repository.SkillExchangeRequestRepository;
import com.skillbank.repository.SkillRepository;
import com.skillbank.repository.StudentProfileRepository;
import com.skillbank.repository.StudentSkillRepository;
import com.skillbank.repository.UserRepository;
import com.skillbank.security.CurrentUser;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class SkillExchangeService {

    private final SkillExchangeRequestRepository exchangeRepository;
    private final StudentSkillRepository studentSkillRepository;
    private final StudentProfileRepository profileRepository;
    private final SkillRepository skillRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;
    private final DtoMapper mapper;
    private final CurrentUser currentUser;

    public SkillExchangeService(SkillExchangeRequestRepository exchangeRepository,
                                StudentSkillRepository studentSkillRepository,
                                StudentProfileRepository profileRepository,
                                SkillRepository skillRepository,
                                UserRepository userRepository,
                                NotificationService notificationService,
                                DtoMapper mapper,
                                CurrentUser currentUser) {
        this.exchangeRepository = exchangeRepository;
        this.studentSkillRepository = studentSkillRepository;
        this.profileRepository = profileRepository;
        this.skillRepository = skillRepository;
        this.userRepository = userRepository;
        this.notificationService = notificationService;
        this.mapper = mapper;
        this.currentUser = currentUser;
    }

    @Transactional(readOnly = true)
    public SkillDtos.ExchangeOverview overview() {
        User me = currentUser.requireVerified();
        List<SkillDtos.ExchangeRequestDto> exchanges = exchangeRepository.findForUser(me.getId()).stream()
                .map(exchange -> dto(exchange, me))
                .toList();

        Map<String, List<String>> myTeach = skillNames(me, SkillType.TEACH);
        Map<String, List<String>> myLearn = skillNames(me, SkillType.LEARN);
        Set<String> myLearnNames = myLearn.keySet();
        Set<String> myTeachNames = myTeach.keySet();

        Map<Long, UserDtos.StudentCard> candidates = new LinkedHashMap<>();
        Map<Long, List<String>> theyCanTeach = new HashMap<>();
        Map<Long, List<String>> theyWantToLearn = new HashMap<>();

        for (StudentSkill other : studentSkillRepository.findAll()) {
            User owner = other.getProfile().getUser();
            if (owner.getId().equals(me.getId()) || owner.getStatus() != AccountStatus.VERIFIED) {
                continue;
            }
            String skillName = other.getSkill().getName();
            if (other.getType() == SkillType.TEACH && myLearnNames.contains(skillName)) {
                candidates.computeIfAbsent(owner.getId(), id -> cardOf(other.getProfile()));
                theyCanTeach.computeIfAbsent(owner.getId(), id -> new ArrayList<>()).add(skillName);
            } else if (other.getType() == SkillType.LEARN && myTeachNames.contains(skillName)) {
                candidates.computeIfAbsent(owner.getId(), id -> cardOf(other.getProfile()));
                theyWantToLearn.computeIfAbsent(owner.getId(), id -> new ArrayList<>()).add(skillName);
            }
        }

        List<SkillDtos.SkillMatch> matches = candidates.entrySet().stream()
                .map(entry -> new SkillDtos.SkillMatch(
                        entry.getValue(),
                        theyCanTeach.getOrDefault(entry.getKey(), List.of()).stream().sorted().toList(),
                        theyWantToLearn.getOrDefault(entry.getKey(), List.of()).stream().sorted().toList()))
                .filter(match -> !match.canTeachYou().isEmpty() && !match.youCanTeach().isEmpty())
                .sorted(Comparator.comparingInt((SkillDtos.SkillMatch match) ->
                        match.canTeachYou().size() + match.youCanTeach().size()).reversed())
                .limit(12)
                .toList();

        Map<Long, long[]> stats = new HashMap<>();
        Map<Long, String> names = new HashMap<>();
        for (StudentSkill studentSkill : studentSkillRepository.findAll()) {
            long[] counts = stats.computeIfAbsent(studentSkill.getSkill().getId(), id -> new long[2]);
            if (studentSkill.getType() == SkillType.TEACH) {
                counts[0]++;
            } else {
                counts[1]++;
            }
            names.put(studentSkill.getSkill().getId(), studentSkill.getSkill().getName());
        }
        List<SkillDtos.SkillSuggestion> popular = stats.entrySet().stream()
                .sorted((a, b) -> Long.compare(b.getValue()[0] + b.getValue()[1], a.getValue()[0] + a.getValue()[1]))
                .limit(10)
                .map(entry -> new SkillDtos.SkillSuggestion(entry.getKey(), names.get(entry.getKey()),
                        entry.getValue()[0], entry.getValue()[1]))
                .toList();

        return new SkillDtos.ExchangeOverview(exchanges, matches, popular);
    }

    @Transactional
    public SkillDtos.ExchangeRequestDto create(SkillDtos.CreateExchangeRequest request) {
        User me = currentUser.requireVerified();
        if (me.getId().equals(request.recipientId())) {
            throw ApiException.badRequest("You cannot send a skill exchange request to yourself");
        }
        User recipient = userRepository.findById(request.recipientId())
                .orElseThrow(() -> ApiException.notFound("Student not found"));
        if (recipient.getStatus() != AccountStatus.VERIFIED) {
            throw ApiException.badRequest("This student is not verified yet");
        }
        Skill teachSkill = skillRepository.findById(request.teachSkillId())
                .orElseThrow(() -> ApiException.notFound("Teaching skill not found"));
        Skill learnSkill = skillRepository.findById(request.learnSkillId())
                .orElseThrow(() -> ApiException.notFound("Learning skill not found"));
        boolean duplicate = exchangeRepository.findBetween(me.getId(), recipient.getId()).stream()
                .anyMatch(exchange -> exchange.getStatus() == ExchangeStatus.PENDING
                        || exchange.getStatus() == ExchangeStatus.ACCEPTED);
        if (duplicate) {
            throw ApiException.conflict("You already have an active exchange with this student");
        }
        SkillExchangeRequest exchange = new SkillExchangeRequest();
        exchange.setRequester(me);
        exchange.setRecipient(recipient);
        exchange.setTeachSkill(teachSkill);
        exchange.setLearnSkill(learnSkill);
        exchange.setMessage(request.message());
        exchangeRepository.save(exchange);
        notificationService.notify(recipient, me, NotificationType.SKILL_EXCHANGE_REQUEST,
                me.getFullName() + " wants to exchange " + teachSkill.getName() + " for " + learnSkill.getName(),
                exchange.getId());
        return dto(exchange, me);
    }

    @Transactional
    public SkillDtos.ExchangeRequestDto updateStatus(Long id, String status) {
        User me = currentUser.get();
        SkillExchangeRequest exchange = exchangeRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Exchange request not found"));
        boolean requester = exchange.getRequester().getId().equals(me.getId());
        boolean recipient = exchange.getRecipient().getId().equals(me.getId());
        if (!requester && !recipient) {
            throw ApiException.forbidden("You are not part of this exchange");
        }
        ExchangeStatus target;
        try {
            target = ExchangeStatus.valueOf(status.toUpperCase());
        } catch (IllegalArgumentException e) {
            throw ApiException.badRequest("Unknown exchange status");
        }
        switch (target) {
            case ACCEPTED, REJECTED -> {
                if (!recipient) {
                    throw ApiException.forbidden("Only the receiver can accept or reject this request");
                }
                if (exchange.getStatus() != ExchangeStatus.PENDING) {
                    throw ApiException.badRequest("This request is not pending");
                }
                exchange.setStatus(target);
                if (target == ExchangeStatus.ACCEPTED) {
                    notificationService.notify(exchange.getRequester(), me, NotificationType.SKILL_EXCHANGE_ACCEPTED,
                            me.getFullName() + " accepted your skill exchange request", exchange.getId());
                }
            }
            case CANCELLED -> {
                if (exchange.getStatus() != ExchangeStatus.PENDING && exchange.getStatus() != ExchangeStatus.ACCEPTED) {
                    throw ApiException.badRequest("This exchange cannot be cancelled");
                }
                exchange.setStatus(ExchangeStatus.CANCELLED);
            }
            case COMPLETED -> {
                if (exchange.getStatus() != ExchangeStatus.ACCEPTED) {
                    throw ApiException.badRequest("Only accepted exchanges can be completed");
                }
                exchange.setStatus(ExchangeStatus.COMPLETED);
            }
            case PENDING -> throw ApiException.badRequest("You cannot move an exchange back to pending");
        }
        exchangeRepository.save(exchange);
        return dto(exchange, me);
    }

    @Transactional
    public SkillDtos.ExchangeRequestDto review(Long id, SkillDtos.ReviewRequest request) {
        User me = currentUser.get();
        SkillExchangeRequest exchange = exchangeRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Exchange request not found"));
        if (!exchange.getRequester().getId().equals(me.getId()) && !exchange.getRecipient().getId().equals(me.getId())) {
            throw ApiException.forbidden("You are not part of this exchange");
        }
        if (exchange.getStatus() != ExchangeStatus.COMPLETED) {
            throw ApiException.badRequest("You can review an exchange only after it is completed");
        }
        exchange.setReviewRating(request.rating());
        exchange.setReviewComment(request.comment());
        exchangeRepository.save(exchange);
        return dto(exchange, me);
    }

    private Map<String, List<String>> skillNames(User user, SkillType type) {
        StudentProfile profile = profileRepository.findByUserId(user.getId()).orElse(null);
        if (profile == null) {
            return Map.of();
        }
        return studentSkillRepository.findByProfileId(profile.getId()).stream()
                .filter(skill -> skill.getType() == type)
                .collect(Collectors.toMap(skill -> skill.getSkill().getName(), skill -> List.of(skill.getSkill().getName()),
                        (a, b) -> a));
    }

    private UserDtos.StudentCard cardOf(StudentProfile profile) {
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
                "Skill match"
        );
    }

    private SkillDtos.ExchangeRequestDto dto(SkillExchangeRequest exchange, User viewer) {
        return new SkillDtos.ExchangeRequestDto(
                exchange.getId(),
                mapper.basic(exchange.getRequester()),
                mapper.basic(exchange.getRecipient()),
                exchange.getTeachSkill().getName(),
                exchange.getLearnSkill().getName(),
                exchange.getMessage(),
                exchange.getStatus().name(),
                exchange.getRecipient().getId().equals(viewer.getId()),
                exchange.getReviewRating(),
                exchange.getReviewComment(),
                exchange.getCreatedAt()
        );
    }
}
