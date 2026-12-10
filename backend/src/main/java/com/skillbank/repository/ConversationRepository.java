package com.skillbank.repository;

import com.skillbank.entity.Conversation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ConversationRepository extends JpaRepository<Conversation, Long> {

    @Query("""
            select c from Conversation c
            where c.userOne.id = :a and c.userTwo.id = :b
               or c.userOne.id = :b and c.userTwo.id = :a
            """)
    Optional<Conversation> findBetween(@Param("a") Long a, @Param("b") Long b);

    @Query("""
            select c from Conversation c
            where c.userOne.id = :userId or c.userTwo.id = :userId
            order by c.lastMessageAt desc nulls last
            """)
    List<Conversation> findAllForUser(@Param("userId") Long userId);
}
