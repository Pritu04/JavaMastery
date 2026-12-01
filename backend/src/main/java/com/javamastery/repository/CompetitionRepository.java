package com.javamastery.repository;

import com.javamastery.entity.Competition;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CompetitionRepository extends JpaRepository<Competition, Long> {
    Optional<Competition> findByRoomCode(String roomCode);
    List<Competition> findAllByOrderByCreatedAtDesc();
}
