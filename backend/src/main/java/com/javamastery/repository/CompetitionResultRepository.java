package com.javamastery.repository;

import com.javamastery.entity.CompetitionResult;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CompetitionResultRepository extends JpaRepository<CompetitionResult, Long> {
    List<CompetitionResult> findByCompetitionIdOrderByFinalRankAsc(Long competitionId);
}
