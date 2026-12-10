package com.skillbank.repository;

import com.skillbank.entity.ProjectApplication;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ProjectApplicationRepository extends JpaRepository<ProjectApplication, Long> {

    List<ProjectApplication> findByProjectIdOrderByCreatedAtDesc(Long projectId);

    Optional<ProjectApplication> findByProjectIdAndApplicantId(Long projectId, Long applicantId);

    List<ProjectApplication> findByApplicantId(Long applicantId);

    long countByProjectIdAndStatus(Long projectId, com.skillbank.entity.enums.ApplicationStatus status);

    void deleteByProjectId(Long projectId);
}
