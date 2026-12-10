package com.skillbank.repository;

import com.skillbank.entity.Follow;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface FollowRepository extends JpaRepository<Follow, Long> {

    Optional<Follow> findByFollowerIdAndFollowingId(Long followerId, Long followingId);

    boolean existsByFollowerIdAndFollowingId(Long followerId, Long followingId);

    @Query("select f.following.id from Follow f where f.follower.id = :userId")
    List<Long> findFollowingIds(@Param("userId") Long userId);

    @Query("select f.follower.id from Follow f where f.following.id = :userId")
    List<Long> findFollowerIds(@Param("userId") Long userId);

    long countByFollowingId(Long userId);
}
