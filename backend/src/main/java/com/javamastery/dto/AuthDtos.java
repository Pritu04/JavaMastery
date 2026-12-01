package com.javamastery.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class AuthDtos {
    public record RegisterRequest(
            @NotBlank @Size(min = 3, max = 40) String username,
            @NotBlank @Email String email,
            @NotBlank @Size(min = 6, max = 100) String password,
            @NotBlank @Size(min = 2, max = 100) String fullName
    ) {}

    public record LoginRequest(
            @NotBlank @Email String email,
            @NotBlank String password
    ) {}

    public record UserProfileDto(
            Long id,
            String username,
            String email,
            String fullName,
            String role,
            int xpPoints,
            int currentLevel,
            String levelTitle,
            int streakDays
    ) {}

    public record AuthResponse(
            String token,
            UserProfileDto user
    ) {}
}
