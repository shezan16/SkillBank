package com.skillbank.repository;

import com.skillbank.entity.Community;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface CommunityRepository extends JpaRepository<Community, Long> {

    Optional<Community> findByNameIgnoreCase(String name);

    boolean existsByNameIgnoreCase(String name);

    @Query("""
            select c from Community c
            where (:q = '' or lower(c.name) like lower(concat('%', :q, '%'))
              or lower(c.description) like lower(concat('%', :q, '%'))
              or lower(c.category) like lower(concat('%', :q, '%')))
            """)
    Page<Community> search(@Param("q") String q, Pageable pageable);

    @Query("""
            select c from Community c
            where c.id in (select m.community.id from CommunityMember m where m.user.id = :userId)
            """)
    Page<Community> findMine(@Param("userId") Long userId, Pageable pageable);
}
