package com.skillbank.repository;

import com.skillbank.entity.CommunityPost;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CommunityPostRepository extends JpaRepository<CommunityPost, Long> {

    Page<CommunityPost> findByCommunityIdOrderByCreatedAtDesc(Long communityId, Pageable pageable);

    List<CommunityPost> findByCommunityId(Long communityId);

    void deleteByCommunityId(Long communityId);
}
