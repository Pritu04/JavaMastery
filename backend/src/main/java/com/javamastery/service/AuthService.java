package com.javamastery.service;

import com.javamastery.config.JwtService;
import com.javamastery.dto.AuthDtos.*;
import com.javamastery.entity.Role;
import com.javamastery.entity.User;
import com.javamastery.exception.ApiException;
import com.javamastery.repository.RoleRepository;
import com.javamastery.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuthenticationManager authenticationManager;
    private final GamificationService gamificationService;

    @Transactional
    public AuthResponse register(RegisterRequest req) {
        if (userRepository.existsByEmail(req.email())) {
            throw new ApiException(HttpStatus.CONFLICT, "Email is already registered");
        }
        if (userRepository.existsByUsername(req.username())) {
            throw new ApiException(HttpStatus.CONFLICT, "Username is already taken");
        }
        Role studentRole = roleRepository.findByName("ROLE_STUDENT")
                .orElseThrow(() -> new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "ROLE_STUDENT not seeded"));

        User user = User.builder()
                .username(req.username().trim())
                .email(req.email().trim().toLowerCase())
                .passwordHash(passwordEncoder.encode(req.password()))
                .fullName(req.fullName().trim())
                .role(studentRole)
                .xpPoints(0)
                .currentLevel(1)
                .streakDays(1)
                .active(true)
                .build();

        User saved = userRepository.save(user);
        String token = jwtService.generateToken(saved, Map.of("role", saved.getRole().getName(), "userId", saved.getId()));
        return new AuthResponse(token, toProfile(saved));
    }

    public AuthResponse login(LoginRequest req) {
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(req.email().trim().toLowerCase(), req.password())
        );
        User user = userRepository.findByEmail(req.email().trim().toLowerCase())
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Invalid credentials"));
        String token = jwtService.generateToken(user, Map.of("role", user.getRole().getName(), "userId", user.getId()));
        return new AuthResponse(token, toProfile(user));
    }

    public UserProfileDto toProfile(User u) {
        return new UserProfileDto(
                u.getId(),
                u.getDisplayUsername(),
                u.getEmail(),
                u.getFullName(),
                u.getRole().getName(),
                u.getXpPoints(),
                u.getCurrentLevel(),
                gamificationService.getLevelTitle(u.getCurrentLevel()),
                u.getStreakDays()
        );
    }
}
