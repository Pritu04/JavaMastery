package com.javamastery.service;

import com.javamastery.dto.QuizDtos.*;
import com.javamastery.entity.*;
import com.javamastery.exception.ApiException;
import com.javamastery.repository.QuizAttemptRepository;
import com.javamastery.repository.QuizRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class QuizService {

    private final QuizRepository quizRepository;
    private final QuizAttemptRepository attemptRepository;
    private final GamificationService gamificationService;

    @Transactional(readOnly = true)
    public QuizView getQuizForStudent(Long quizId) {
        Quiz quiz = quizRepository.findById(quizId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Quiz not found"));

        List<QuestionView> questions = quiz.getQuestions().stream()
                .map(q -> new QuestionView(
                        q.getId(),
                        q.getPrompt(),
                        q.getCodeSnippet(),
                        q.getDifficulty(),
                        q.getOptions().stream()
                                .map(opt -> new OptionView(opt.getId(), opt.getOptionLabel(), opt.getOptionText()))
                                .toList()
                ))
                .toList();

        return new QuizView(
                quiz.getId(),
                quiz.getTopicId(),
                quiz.getTitle(),
                quiz.getDescription(),
                quiz.getTimeLimitSeconds(),
                quiz.getPassingPercentage(),
                quiz.getXpReward(),
                questions
        );
    }

    @Transactional
    public QuizSubmitResponse submitQuiz(User user, Long quizId, QuizSubmitRequest request) {
        Quiz quiz = quizRepository.findById(quizId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Quiz not found"));

        int totalQuestions = quiz.getQuestions().size();
        if (totalQuestions == 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Quiz has no questions");
        }

        int correctCount = 0;
        List<QuestionResultDto> breakdown = new ArrayList<>();

        for (Question q : quiz.getQuestions()) {
            Long selectedId = request.answers().get(q.getId());
            QuestionOption correctOpt = q.getOptions().stream()
                    .filter(QuestionOption::isCorrect)
                    .findFirst()
                    .orElseThrow();

            boolean isCorrect = selectedId != null && selectedId.equals(correctOpt.getId());
            if (isCorrect) {
                correctCount++;
            }
            breakdown.add(new QuestionResultDto(q.getId(), selectedId, correctOpt.getId(), isCorrect, q.getExplanation()));
        }

        double pct = (correctCount * 100.0) / totalQuestions;
        boolean passed = pct >= quiz.getPassingPercentage();
        int score = correctCount * 100;

        QuizAttempt attempt = attemptRepository.save(QuizAttempt.builder()
                .userId(user.getId())
                .quizId(quiz.getId())
                .score(score)
                .totalQuestions(totalQuestions)
                .correctCount(correctCount)
                .percentage(BigDecimal.valueOf(pct).setScale(2, RoundingMode.HALF_UP))
                .passed(passed)
                .durationSeconds(Math.max(1, request.durationSeconds()))
                .build());

        int xpAwarded = 0;
        if (passed) {
            xpAwarded = gamificationService.awardXpIdempotent(
                    user,
                    "QUIZ_PASS",
                    String.valueOf(quiz.getId()),
                    quiz.getXpReward(),
                    "Passed quiz: " + quiz.getTitle()
            );
        }

        return new QuizSubmitResponse(
                attempt.getId(),
                score,
                totalQuestions,
                correctCount,
                Math.round(pct * 100.0) / 100.0,
                passed,
                xpAwarded,
                breakdown
        );
    }
}
