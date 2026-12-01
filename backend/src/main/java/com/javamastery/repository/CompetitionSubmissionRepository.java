package com.javamastery.repository;

import com.javamastery.entity.CompetitionSubmission;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CompetitionSubmissionRepository extends JpaRepository<CompetitionSubmission, Long> {
    boolean existsByCompetitionIdAndUserIdAndQuestionId(Long competitionId, Long userId, Long questionId);
}
