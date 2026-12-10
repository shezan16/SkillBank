package com.skillbank.repository;

import com.skillbank.entity.Post;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface PostRepository extends JpaRepository<Post, Long> {

    @Query(value = """
            select p from Post p
            where p.community is null
              and (
                p.author.id = :me
                or p.visibility = com.skillbank.entity.enums.PostVisibility.PUBLIC
                or (
                  p.visibility = com.skillbank.entity.enums.PostVisibility.CONNECTIONS_ONLY
                  and p.author.id in :network
                )
              )
            """,
            countQuery = """
            select count(p) from Post p
            where p.community is null
              and (
                p.author.id = :me
                or p.visibility = com.skillbank.entity.enums.PostVisibility.PUBLIC
                or (
                  p.visibility = com.skillbank.entity.enums.PostVisibility.CONNECTIONS_ONLY
                  and p.author.id in :network
                )
              )
            """)
    Page<Post> findFeed(@Param("me") Long me, @Param("network") List<Long> network, Pageable pageable);

    Page<Post> findByAuthorId(Long authorId, Pageable pageable);

    @Query(value = """
            select p from Post p
            where p.author.id = :authorId
              and p.community is null
              and (
                p.author.id = :me
                or p.visibility = com.skillbank.entity.enums.PostVisibility.PUBLIC
                or (
                  p.visibility = com.skillbank.entity.enums.PostVisibility.CONNECTIONS_ONLY
                  and p.author.id in :connections
                )
              )
            """,
            countQuery = """
            select count(p) from Post p
            where p.author.id = :authorId
              and p.community is null
              and (
                p.author.id = :me
                or p.visibility = com.skillbank.entity.enums.PostVisibility.PUBLIC
                or (
                  p.visibility = com.skillbank.entity.enums.PostVisibility.CONNECTIONS_ONLY
                  and p.author.id in :connections
                )
              )
            """)
    Page<Post> findVisibleByAuthorId(@Param("authorId") Long authorId,
                                     @Param("me") Long me,
                                     @Param("connections") List<Long> connections,
                                     Pageable pageable);

    long countByAuthorId(Long authorId);

    @Query("""
            select p from Post p
            where lower(p.content) like lower(concat('%', :q, '%'))
              and (p.visibility = com.skillbank.entity.enums.PostVisibility.PUBLIC or p.author.id = :me)
            """)
    Page<Post> search(@Param("q") String q, @Param("me") Long me, Pageable pageable);

    @Query("select p from Post p where p.author.id in :authorIds")
    List<Post> findByAuthorIds(@Param("authorIds") List<Long> authorIds);

    @Modifying
    @Query("update Post p set p.sharedPost = null where p.sharedPost.id = :postId")
    int clearSharesOf(@Param("postId") Long postId);
}
