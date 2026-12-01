package com.javamastery.controller;

import com.javamastery.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/leaderboard")
@RequiredArgsConstructor
public class LeaderboardController {

    private final UserRepository userRepository;

    @GetMapping
    public ResponseEntity<?> globalLeaderboard() {
        var topUsers = userRepository.findTop50ByOrderByXpPointsDesc().stream()
                .map(u -> Map.of(
                        "id", u.getId(),
                        "username", u.getDisplayUsername(),
                        "fullName", u.getFullName(),
                        "xpPoints", u.getXpPoints(),
                        "currentLevel", u.getCurrentLevel(),
                        "streakDays", u.getStreakDays()
                ))
                .toList();
        return ResponseEntity.ok(topUsers);
    }
}
