package com.javamastery.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

@Entity
@Table(name = "competition_submissions", uniqueConstraints = {
        @UniqueConstraint(columnNames = {"competition_id", "user_id", "question_id"})
})
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class CompetitionSubmission {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "competition_id", nullable = false)
    private Long competitionId;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "question_id", nullable = false)
    private Long questionId;

    @Column(name = "selected_option_id", nullable = false)
    private Long selectedOptionId;

    @Column(name = "is_correct", nullable = false)
    private boolean correct;

    @Column(name = "base_points", nullable = false)
    private int basePoints;

    @Column(name = "speed_bonus", nullable = false)
    private int speedBonus;

    @Column(name = "total_points", nullable = false)
    private int totalPoints;

    @Column(name = "response_time_ms", nullable = false)
    private long responseTimeMs;

    @Column(name = "submitted_at", nullable = false)
    @Builder.Default
    private Instant submittedAt = Instant.now();
}
