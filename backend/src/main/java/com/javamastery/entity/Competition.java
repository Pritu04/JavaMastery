package com.javamastery.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

@Entity
@Table(name = "competitions")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Competition {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "room_code", nullable = false, unique = true, length = 12)
    private String roomCode;

    @Column(nullable = false, length = 160)
    private String title;

    @Column(name = "topic_category", nullable = false, length = 80)
    private String topicCategory;

    @Column(nullable = false, length = 24)
    private String difficulty;

    @Column(nullable = false, length = 24)
    @Builder.Default
    private String status = "UPCOMING";

    @Column(name = "question_timer_seconds", nullable = false)
    @Builder.Default
    private int questionTimerSeconds = 20;

    @Column(name = "max_participants", nullable = false)
    @Builder.Default
    private int maxParticipants = 100;

    @Column(name = "created_by", nullable = false)
    private Long createdBy;

    @Column(name = "scheduled_start")
    private Instant scheduledStart;

    @Column(name = "started_at")
    private Instant startedAt;

    @Column(name = "ended_at")
    private Instant endedAt;
}
