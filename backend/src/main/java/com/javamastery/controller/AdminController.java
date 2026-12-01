package com.javamastery.controller;

import com.javamastery.entity.*;
import com.javamastery.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
public class AdminController {

    private final UserRepository userRepository;
    private final QuizRepository quizRepository;
    private final CompetitionRepository competitionRepository;

    @GetMapping("/stats")
    public ResponseEntity<?> getStats() {
        return ResponseEntity.ok(Map.of(
                "totalStudents", userRepository.count(),
                "totalQuizzes", quizRepository.count(),
                "totalCompetitions", competitionRepository.count()
        ));
    }

    @GetMapping("/users")
    public ResponseEntity<?> listUsers() {
        return ResponseEntity.ok(userRepository.findAll().stream().map(u -> Map.of(
                "id", u.getId(),
                "username", u.getDisplayUsername(),
                "email", u.getEmail(),
                "fullName", u.getFullName(),
                "role", u.getRole().getName(),
                "xpPoints", u.getXpPoints(),
                "currentLevel", u.getCurrentLevel(),
                "active", u.isActive()
        )).toList());
    }

    @PostMapping("/quizzes/{quizId}/questions")
    public ResponseEntity<?> addQuestion(@PathVariable Long quizId, @RequestBody Question question) {
        Quiz quiz = quizRepository.findById(quizId).orElseThrow();
        question.setQuiz(quiz);
        quiz.getQuestions().add(question);
        quizRepository.save(quiz);
        return ResponseEntity.ok(Map.of("saved", true));
    }
}
