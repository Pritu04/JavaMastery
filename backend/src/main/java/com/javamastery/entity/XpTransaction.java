package com.javamastery.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

@Entity
@Table(name = "xp_transactions", uniqueConstraints = {
        @UniqueConstraint(columnNames = {"user_id", "source_type", "source_id"})
})
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class XpTransaction {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "source_type", nullable = false, length = 48)
    private String sourceType;

    @Column(name = "source_id", nullable = false, length = 80)
    private String sourceId;

    @Column(name = "xp_amount", nullable = false)
    private int xpAmount;

    @Column(nullable = false)
    private String description;

    @Column(name = "created_at", nullable = false)
    @Builder.Default
    private Instant createdAt = Instant.now();
}
