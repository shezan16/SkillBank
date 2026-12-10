package com.skillbank.repository;

import com.skillbank.entity.StudentProfile;
import com.skillbank.entity.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface StudentProfileRepository extends JpaRepository<StudentProfile, Long> {

    Optional<StudentProfile> findByUser(User user);

    Optional<StudentProfile> findByUserId(Long userId);

    boolean existsByUniversityIdAndStudentId(Long universityId, String studentId);

    long countByUniversityId(Long universityId);

    @Query("""
            select p from StudentProfile p
              join p.user u
              join p.university un
            where u.status = com.skillbank.entity.enums.AccountStatus.VERIFIED
              and (:q = '' or lower(u.fullName) like lower(concat('%', :q, '%'))
                or lower(un.name) like lower(concat('%', :q, '%'))
                or lower(p.department) like lower(concat('%', :q, '%'))
                or exists (
                  select ss from StudentSkill ss
                  where ss.profile = p and lower(ss.skill.name) like lower(concat('%', :q, '%'))
                ))
              and (:university = '' or lower(un.name) like lower(concat('%', :university, '%')))
              and (:department = '' or lower(p.department) like lower(concat('%', :department, '%')))
            """)
    Page<StudentProfile> search(@Param("q") String q,
                                @Param("university") String university,
                                @Param("department") String department,
                                Pageable pageable);

    @Query("""
            select p from StudentProfile p
            where p.id <> :excludeId
              and p.user.status = com.skillbank.entity.enums.AccountStatus.VERIFIED
              and p.department = :department
            """)
    List<StudentProfile> findByDepartment(@Param("department") String department,
                                          @Param("excludeId") Long excludeId,
                                          Pageable pageable);

    @Query("select p from StudentProfile p where p.user.id in :userIds")
    List<StudentProfile> findByUserIds(@Param("userIds") List<Long> userIds);

    @Query("""
            select distinct p from StudentProfile p
              join StudentSkill ss on ss.profile = p
            where ss.skill.id = :skillId
              and ss.type = com.skillbank.entity.enums.SkillType.TEACH
              and p.user.status = com.skillbank.entity.enums.AccountStatus.VERIFIED
              and p.user.id <> :excludeUserId
            """)
    List<StudentProfile> findTeachersOfSkill(@Param("skillId") Long skillId,
                                             @Param("excludeUserId") Long excludeUserId);
}
