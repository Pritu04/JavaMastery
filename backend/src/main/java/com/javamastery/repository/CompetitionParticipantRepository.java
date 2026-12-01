package com.javamastery.repository;

import com.javamastery.entity.CompetitionParticipant;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CompetitionParticipantRepository extends JpaRepository<CompetitionParticipant, Long> {
    Optional<CompetitionParticipant> findByCompetitionIdAndUserId(Long competitionId, Long userId);
    List<CompetitionParticipant> findByCompetitionIdOrderByCurrentScoreDescCorrectCountDescTotalResponseMsAscJoinedAtAsc(Long competitionId);
    long countByCompetitionId(Long competitionId);
}
