package com.javamastery.service;

import com.javamastery.entity.User;
import com.javamastery.entity.XpTransaction;
import com.javamastery.repository.UserRepository;
import com.javamastery.repository.XpTransactionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class GamificationService {

    private final UserRepository userRepository;
    private final XpTransactionRepository xpTransactionRepository;

    private static final int[] LEVEL_THRESHOLDS = {0, 250, 600, 1100, 1800, 2700, 4000, 6000};
    private static final String[] LEVEL_TITLES = {
            "Code Beginner",
            "Java Explorer",
            "Logic Builder",
            "Code Warrior",
            "Java Master",
            "Full Stack Ninja",
            "Software Engineer",
            "Coding Legend"
    };

    @Transactional
    public int awardXpIdempotent(User user, String sourceType, String sourceId, int xpAmount, String description) {
        if (xpAmount <= 0 || xpTransactionRepository.existsByUserIdAndSourceTypeAndSourceId(user.getId(), sourceType, sourceId)) {
            return 0;
        }
        xpTransactionRepository.save(XpTransaction.builder()
                .userId(user.getId())
                .sourceType(sourceType)
                .sourceId(sourceId)
                .xpAmount(xpAmount)
                .description(description)
                .build());

        int updatedXp = user.getXpPoints() + xpAmount;
        user.setXpPoints(updatedXp);
        user.setCurrentLevel(computeLevel(updatedXp));
        userRepository.save(user);
        return xpAmount;
    }

    public int computeLevel(int xp) {
        int level = 1;
        for (int i = 0; i < LEVEL_THRESHOLDS.length; i++) {
            if (xp >= LEVEL_THRESHOLDS[i]) {
                level = i + 1;
            }
        }
        return level;
    }

    public String getLevelTitle(int level) {
        int idx = Math.max(0, Math.min(level - 1, LEVEL_TITLES.length - 1));
        return LEVEL_TITLES[idx];
    }
}
