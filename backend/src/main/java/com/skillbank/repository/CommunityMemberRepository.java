package com.skillbank.repository;

import com.skillbank.entity.CommunityMember;
import com.skillbank.entity.enums.CommunityRole;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CommunityMemberRepository extends JpaRepository<CommunityMember, Long> {

    Optional<CommunityMember> findByCommunityIdAndUserId(Long communityId, Long userId);

    List<CommunityMember> findByCommunityId(Long communityId);

    long countByCommunityId(Long communityId);

    boolean existsByCommunityIdAndUserId(Long communityId, Long userId);

    List<CommunityMember> findByUserId(Long userId);

    long countByCommunityIdAndRole(Long communityId, CommunityRole role);

    void deleteByCommunityIdAndUserId(Long communityId, Long userId);
}
