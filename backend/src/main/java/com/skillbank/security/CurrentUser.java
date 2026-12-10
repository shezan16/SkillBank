package com.skillbank.security;

import com.skillbank.entity.User;
import com.skillbank.entity.enums.AccountStatus;
import com.skillbank.exception.ApiException;
import com.skillbank.repository.UserRepository;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

@Component
public class CurrentUser {

    private final UserRepository userRepository;

    public CurrentUser(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public User get() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !(authentication.getPrincipal() instanceof UserPrincipal principal)) {
            throw ApiException.unauthorized("Authentication is required");
        }
        return userRepository.findById(principal.getId())
                .orElseThrow(() -> ApiException.unauthorized("The account no longer exists"));
    }

    public Long id() {
        return get().getId();
    }

    public User requireVerified() {
        User user = get();
        if (user.getStatus() == AccountStatus.SUSPENDED) {
            throw ApiException.forbidden("Your account is suspended");
        }
        if (user.getStatus() != AccountStatus.VERIFIED) {
            throw ApiException.forbidden("Your student account must be verified before you can use this feature");
        }
        return user;
    }
}
