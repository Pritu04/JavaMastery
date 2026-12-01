package com.javamastery.controller;

import com.javamastery.dto.CompetitionDtos.*;
import com.javamastery.entity.Competition;
import com.javamastery.entity.Question;
import com.javamastery.entity.User;
import com.javamastery.exception.ApiException;
import com.javamastery.repository.CompetitionRepository;
import com.javamastery.repository.CompetitionResultRepository;
import com.javamastery.repository.QuizRepository;
import com.javamastery.service.CompetitionEngineService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/competitions")
@RequiredArgsConstructor
public class CompetitionController {

    private final CompetitionRepository competitionRepository;
    private final CompetitionResultRepository resultRepository;
    private final QuizRepository quizRepository;
    private final CompetitionEngineService engineService;

    @GetMapping
    public ResponseEntity<List<Competition>> list() {
        return ResponseEntity.ok(competitionRepository.findAllByOrderByCreatedAtDesc());
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Competition> create(
            @AuthenticationPrincipal User admin,
            @Valid @RequestBody CreateCompetitionRequest req
    ) {
        return ResponseEntity.ok(engineService.createCompetition(admin, req));
    }

    @PostMapping("/{id}/join")
    public ResponseEntity<?> join(@AuthenticationPrincipal User user, @PathVariable Long id) {
        return ResponseEntity.ok(engineService.joinCompetition(user, id));
    }

    @PostMapping("/join-by-code/{roomCode}")
    public ResponseEntity<?> joinByCode(@AuthenticationPrincipal User user, @PathVariable String roomCode) {
        Competition comp = competitionRepository.findByRoomCode(roomCode.trim().toUpperCase())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Invalid competition room code"));
        return ResponseEntity.ok(engineService.joinCompetition(user, comp.getId()));
    }

    @PostMapping("/{id}/start")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> start(@PathVariable Long id, @RequestParam Long quizId) {
        List<Question> questions = quizRepository.findById(quizId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Quiz not found"))
                .getQuestions();
        engineService.startCompetition(id, questions);
        return ResponseEntity.ok(java.util.Map.of("started", true));
    }

    @PostMapping("/{id}/submit")
    public ResponseEntity<?> submit(
            @AuthenticationPrincipal User user,
            @PathVariable Long id,
            @Valid @RequestBody SubmitAnswerRequest req
    ) {
        return ResponseEntity.ok(engineService.submitAnswer(user, id, req));
    }

    @GetMapping("/{id}/leaderboard")
    public ResponseEntity<List<LeaderboardEntry>> leaderboard(@PathVariable Long id) {
        return ResponseEntity.ok(engineService.getLeaderboard(id));
    }

    @GetMapping("/{id}/results")
    public ResponseEntity<?> results(@PathVariable Long id) {
        return ResponseEntity.ok(resultRepository.findByCompetitionIdOrderByFinalRankAsc(id));
    }
}
