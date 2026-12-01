package com.javamastery.dto;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.util.List;
import java.util.Map;

public class QuizDtos {
    public record OptionView(Long id, String label, String text) {}

    public record QuestionView(Long id, String prompt, String codeSnippet, String difficulty, List<OptionView> options) {}

    public record QuizView(Long id, Long topicId, String title, String description, int timeLimitSeconds, int passingPercentage, int xpReward, List<QuestionView> questions) {}

    public record QuizSubmitRequest(
            @NotNull Integer durationSeconds,
            @NotEmpty Map<Long, Long> answers
    ) {}

    public record QuestionResultDto(Long questionId, Long selectedOptionId, Long correctOptionId, boolean correct, String explanation) {}

    public record QuizSubmitResponse(
            Long attemptId,
            int score,
            int totalQuestions,
            int correctCount,
            double percentage,
            boolean passed,
            int xpAwarded,
            List<QuestionResultDto> breakdown
    ) {}
}
