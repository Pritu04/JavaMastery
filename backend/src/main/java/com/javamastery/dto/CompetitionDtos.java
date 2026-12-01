package com.javamastery.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.util.List;

public class CompetitionDtos {
    public record CreateCompetitionRequest(
            @NotBlank String title,
            @NotBlank String topicCategory,
            @NotBlank String difficulty,
            @Min(10) @Max(60) int questionTimerSeconds,
            @Min(2) @Max(500) int maxParticipants,
            @NotNull List<Long> questionIds
    ) {}

    public record SubmitAnswerRequest(
            @NotNull Long questionId,
            @NotNull Long selectedOptionId
    ) {}

    public record LeaderboardEntry(
            int rank,
            Long userId,
            String username,
            String fullName,
            String nickname,
            String characterId,
            int score,
            int correctCount,
            long totalResponseMs
    ) {}

    public record WinnerSummary(
            int rank,
            Long userId,
            String username,
            String fullName,
            String nickname,
            String characterId,
            int totalPoints,
            int correctAnswers,
            int incorrectAnswers,
            double accuracyPct,
            long completionTimeMs
    ) {}
}
