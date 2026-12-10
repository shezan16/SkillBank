package com.skillbank.repository;

import com.skillbank.entity.User;
import com.skillbank.entity.enums.AccountStatus;
import com.skillbank.entity.enums.Role;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCase(String email);

    Optional<User> findByPasswordResetToken(String token);

    long countByStatus(AccountStatus status);

    long countByRole(Role role);

    long countByRoleAndStatus(Role role, AccountStatus status);

    Page<User> findByStatus(AccountStatus status, Pageable pageable);

    Page<User> findByRole(Role role, Pageable pageable);

    Page<User> findByRoleAndStatus(Role role, AccountStatus status, Pageable pageable);

    @Query("""
            select u from User u
            where u.role = com.skillbank.entity.enums.Role.STUDENT
              and (lower(u.fullName) like lower(concat('%', :q, '%'))
                or lower(u.email) like lower(concat('%', :q, '%')))
            """)
    Page<User> searchByNameOrEmail(@Param("q") String q, Pageable pageable);
}
