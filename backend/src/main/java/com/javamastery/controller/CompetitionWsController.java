package com.javamastery.controller;

import com.javamastery.dto.CompetitionDtos.SubmitAnswerRequest;
import com.javamastery.entity.User;
import com.javamastery.service.CompetitionEngineService;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.stereotype.Controller;

import java.security.Principal;

@Controller
@RequiredArgsConstructor
public class CompetitionWsController {

    private final CompetitionEngineService engineService;

    @MessageMapping("/competitions/{competitionId}/answer")
    public void handleAnswer(
            @DestinationVariable Long competitionId,
            SubmitAnswerRequest payload,
            Principal principal
    ) {
        if (principal instanceof UsernamePasswordAuthenticationToken auth && auth.getPrincipal() instanceof User user) {
            engineService.submitAnswer(user, competitionId, payload);
        }
    }
}
