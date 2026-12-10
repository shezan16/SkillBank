package com.skillbank.repository;

import com.skillbank.entity.Skill;
import com.skillbank.entity.StudentProfile;
import com.skillbank.entity.StudentSkill;
import com.skillbank.entity.enums.SkillType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface StudentSkillRepository extends JpaRepository<StudentSkill, Long> {

    List<StudentSkill> findByProfileId(Long profileId);

    Optional<StudentSkill> findByProfileAndSkillAndType(StudentProfile profile, Skill skill, SkillType type);

    boolean existsByProfileAndSkillAndType(StudentProfile profile, Skill skill, SkillType type);

    @Query("select count(ss) from StudentSkill ss where ss.profile.id = :profileId and ss.type = :type")
    long countByProfileAndType(@Param("profileId") Long profileId, @Param("type") SkillType type);

    void deleteByProfileIdAndSkillIdAndType(Long profileId, Long skillId, SkillType type);
}
