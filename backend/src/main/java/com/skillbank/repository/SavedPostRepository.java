package com.skillbank.repository;

import com.skillbank.entity.SavedPost;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface SavedPostRepository extends JpaRepository<SavedPost, Long> {

    Optional<SavedPost> findByPostIdAndUserId(Long postId, Long userId);

    Page<SavedPost> findByUserIdOrderByCreatedAtDesc(Long userId, Pageable pageable);

    @Query(value = """
            select sp from SavedPost sp
            where sp.user.id = :me
              and (
                sp.post.author.id = :me
                or sp.post.visibility = com.skillbank.entity.enums.PostVisibility.PUBLIC
                or (
                  sp.post.visibility = com.skillbank.entity.enums.PostVisibility.CONNECTIONS_ONLY
                  and sp.post.author.id in :connections
                )
              )
            """,
            countQuery = """
            select count(sp) from SavedPost sp
            where sp.user.id = :me
              and (
                sp.post.author.id = :me
                or sp.post.visibility = com.skillbank.entity.enums.PostVisibility.PUBLIC
                or (
                  sp.post.visibility = com.skillbank.entity.enums.PostVisibility.CONNECTIONS_ONLY
                  and sp.post.author.id in :connections
                )
              )
            """)
    Page<SavedPost> findVisibleForUser(@Param("me") Long me,
                                       @Param("connections") List<Long> connections,
                                       Pageable pageable);

    boolean existsByPostIdAndUserId(Long postId, Long userId);

    void deleteByPostId(Long postId);
}
