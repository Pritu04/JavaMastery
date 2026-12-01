package com.javamastery.controller;

import com.javamastery.entity.User;
import com.javamastery.service.GamificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/student")
@RequiredArgsConstructor
public class StudentController {

    private final GamificationService gamificationService;

    @GetMapping("/dashboard")
    public ResponseEntity<?> dashboard(@AuthenticationPrincipal User user) {
        return ResponseEntity.ok(Map.of(
                "id", user.getId(),
                "username", user.getDisplayUsername(),
                "fullName", user.getFullName(),
                "xpPoints", user.getXpPoints(),
                "currentLevel", user.getCurrentLevel(),
                "levelTitle", gamificationService.getLevelTitle(user.getCurrentLevel()),
                "streakDays", user.getStreakDays()
        ));
    }
}
