package com.skillbank.repository;

import com.skillbank.entity.SkillExchangeRequest;
import com.skillbank.entity.enums.ExchangeStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface SkillExchangeRequestRepository extends JpaRepository<SkillExchangeRequest, Long> {

    @Query("""
            select r from SkillExchangeRequest r
            where r.requester.id = :userId or r.recipient.id = :userId
            order by r.createdAt desc
            """)
    List<SkillExchangeRequest> findForUser(@Param("userId") Long userId);

    @Query("""
            select r from SkillExchangeRequest r
            where (r.requester.id = :a and r.recipient.id = :b)
               or (r.requester.id = :b and r.recipient.id = :a)
            """)
    List<SkillExchangeRequest> findBetween(@Param("a") Long a, @Param("b") Long b);

    long countByRecipientIdAndStatus(Long recipientId, ExchangeStatus status);

    List<SkillExchangeRequest> findByStatus(ExchangeStatus status);
}
