package com.skillbank.entity;

import com.skillbank.entity.enums.SkillType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

@Entity
@Table(name = "student_skills",
        uniqueConstraints = @UniqueConstraint(name = "uk_student_skill", columnNames = {"profile_id", "skill_id", "skill_type"}),
        indexes = {
                @Index(name = "idx_student_skills_skill", columnList = "skill_id"),
                @Index(name = "idx_student_skills_type", columnList = "skill_type")
        })
public class StudentSkill extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "profile_id", nullable = false)
    private StudentProfile profile;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "skill_id", nullable = false)
    private Skill skill;

    @Enumerated(EnumType.STRING)
    @Column(name = "skill_type", nullable = false, length = 10)
    private SkillType type;

    public StudentSkill() {
    }

    public StudentSkill(StudentProfile profile, Skill skill, SkillType type) {
        this.profile = profile;
        this.skill = skill;
        this.type = type;
    }

    public StudentProfile getProfile() {
        return profile;
    }

    public void setProfile(StudentProfile profile) {
        this.profile = profile;
    }

    public Skill getSkill() {
        return skill;
    }

    public void setSkill(Skill skill) {
        this.skill = skill;
    }

    public SkillType getType() {
        return type;
    }

    public void setType(SkillType type) {
        this.type = type;
    }
}
