package com.javamastery.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

@Entity
@Table(name = "competition_participants", uniqueConstraints = {
        @UniqueConstraint(columnNames = {"competition_id", "user_id"})
})
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class CompetitionParticipant {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "competition_id", nullable = false)
    private Long competitionId;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "nickname", length = 40)
    private String nickname;

    @Column(name = "character_id", length = 40)
    private String characterId;

    @Column(name = "joined_at", nullable = false)
    @Builder.Default
    private Instant joinedAt = Instant.now();

    @Column(name = "current_score", nullable = false)
    @Builder.Default
    private int currentScore = 0;

    @Column(name = "correct_count", nullable = false)
    @Builder.Default
    private int correctCount = 0;

    @Column(name = "total_response_ms", nullable = false)
    @Builder.Default
    private long totalResponseMs = 0L;
}
