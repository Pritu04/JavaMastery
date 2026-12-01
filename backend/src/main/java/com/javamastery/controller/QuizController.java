package com.javamastery.controller;

import com.javamastery.dto.QuizDtos.*;
import com.javamastery.entity.User;
import com.javamastery.repository.QuizAttemptRepository;
import com.javamastery.service.QuizService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class QuizController {

    private final QuizService quizService;
    private final QuizAttemptRepository attemptRepository;

    @GetMapping("/quizzes/{id}")
    public ResponseEntity<QuizView> getQuiz(@PathVariable Long id) {
        return ResponseEntity.ok(quizService.getQuizForStudent(id));
    }

    @PostMapping("/quizzes/{id}/submit")
    public ResponseEntity<QuizSubmitResponse> submitQuiz(
            @AuthenticationPrincipal User user,
            @PathVariable Long id,
            @Valid @RequestBody QuizSubmitRequest request
    ) {
        return ResponseEntity.ok(quizService.submitQuiz(user, id, request));
    }

    @GetMapping("/quiz-attempts/history")
    public ResponseEntity<?> history(@AuthenticationPrincipal User user) {
        return ResponseEntity.ok(attemptRepository.findByUserIdOrderBySubmittedAtDesc(user.getId()));
    }
}
