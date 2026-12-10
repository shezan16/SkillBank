package com.skillbank.repository;

import com.skillbank.entity.Project;
import com.skillbank.entity.enums.ProjectStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ProjectRepository extends JpaRepository<Project, Long> {

    @Query("""
            select distinct p from Project p
            where (:q = '' or lower(p.title) like lower(concat('%', :q, '%'))
              or lower(p.description) like lower(concat('%', :q, '%')))
              and (:status is null or p.status = :status)
            """)
    Page<Project> search(@Param("q") String q, @Param("status") ProjectStatus status, Pageable pageable);

    @Query("""
            select p from Project p
            where p.owner.id = :userId
               or p.id in (select m.project.id from ProjectMember m where m.user.id = :userId)
            """)
    Page<Project> findMine(@Param("userId") Long userId, Pageable pageable);

    long countByStatus(ProjectStatus status);
}
