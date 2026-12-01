package com.javamastery.service;

import com.javamastery.dto.CompetitionDtos.*;
import com.javamastery.entity.*;
import com.javamastery.exception.ApiException;
import com.javamastery.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.*;

@Service
@RequiredArgsConstructor
public class CompetitionEngineService {

    private final CompetitionRepository competitionRepository;
    private final CompetitionParticipantRepository participantRepository;
    private final CompetitionSubmissionRepository submissionRepository;
    private final CompetitionResultRepository resultRepository;
    private final UserRepository userRepository;
    private final GamificationService gamificationService;
    private final SimpMessagingTemplate messagingTemplate;

    private final ScheduledExecutorService scheduler = Executors.newScheduledThreadPool(4);
    private final Map<Long, ActiveQuestionWindow> activeQuestions = new ConcurrentHashMap<>();

    private record ActiveQuestionWindow(Long questionId, Long correctOptionId, Instant startedAt, Instant closesAt, int timerSeconds) {}

    @Transactional
    public Competition createCompetition(User admin, CreateCompetitionRequest req) {
        String roomCode = "JM-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase();
        return competitionRepository.save(Competition.builder()
                .roomCode(roomCode)
                .title(req.title().trim())
                .topicCategory(req.topicCategory().trim())
                .difficulty(req.difficulty().trim().toUpperCase())
                .status("UPCOMING")
                .questionTimerSeconds(req.questionTimerSeconds())
                .maxParticipants(req.maxParticipants())
                .createdBy(admin.getId())
                .build());
    }

    @Transactional
    public CompetitionParticipant joinCompetition(User user, Long competitionId) {
        Competition comp = competitionRepository.findById(competitionId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Competition not found"));
        if ("ENDED".equals(comp.getStatus())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Competition has already ended");
        }
        Optional<CompetitionParticipant> existing = participantRepository.findByCompetitionIdAndUserId(competitionId, user.getId());
        if (existing.isPresent()) {
            return existing.get();
        }
        if (participantRepository.countByCompetitionId(competitionId) >= comp.getMaxParticipants()) {
            throw new ApiException(HttpStatus.CONFLICT, "Competition room is full");
        }
        CompetitionParticipant saved = participantRepository.save(CompetitionParticipant.builder()
                .competitionId(competitionId)
                .userId(user.getId())
                .nickname(user.getFullName())
                .characterId("turbo-duck")
                .build());

        List<LeaderboardEntry> board = getLeaderboard(competitionId);
        messagingTemplate.convertAndSend("/topic/competitions/" + competitionId + "/leaderboard", board);
        messagingTemplate.convertAndSend("/topic/competitions/" + competitionId, Map.of(
                "event", "PARTICIPANT_JOINED",
                "competitionId", competitionId,
                "userId", user.getId(),
                "nickname", saved.getNickname(),
                "characterId", saved.getCharacterId(),
                "leaderboard", board
        ));
        return saved;
    }

    @Transactional
    public void startCompetition(Long competitionId, List<Question> questions) {
        Competition comp = competitionRepository.findById(competitionId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Competition not found"));
        if (!"UPCOMING".equals(comp.getStatus())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Competition already started or ended");
        }
        comp.setStatus("LIVE");
        comp.setStartedAt(Instant.now());
        competitionRepository.save(comp);

        messagingTemplate.convertAndSend("/topic/competitions/" + competitionId, Map.of(
                "event", "COMPETITION_STARTED",
                "competitionId", competitionId,
                "totalQuestions", questions.size()
        ));

        scheduleNextQuestion(competitionId, questions, 0, comp.getQuestionTimerSeconds());
    }

    private void scheduleNextQuestion(Long competitionId, List<Question> questions, int index, int timerSeconds) {
        if (index >= questions.size()) {
            finishCompetition(competitionId, questions.size());
            return;
        }
        Question q = questions.get(index);
        QuestionOption correctOpt = q.getOptions().stream().filter(QuestionOption::isCorrect).findFirst().orElseThrow();
        Instant now = Instant.now();
        Instant closesAt = now.plusSeconds(timerSeconds);

        activeQuestions.put(competitionId, new ActiveQuestionWindow(q.getId(), correctOpt.getId(), now, closesAt, timerSeconds));

        // Never send correctOptionId to clients before the question closes
        List<Map<String, Object>> safeOptions = q.getOptions().stream()
                .map(o -> Map.<String, Object>of("id", o.getId(), "label", o.getOptionLabel(), "text", o.getOptionText()))
                .toList();

        messagingTemplate.convertAndSend("/topic/competitions/" + competitionId, Map.of(
                "event", "QUESTION_START",
                "questionIndex", index + 1,
                "totalQuestions", questions.size(),
                "questionId", q.getId(),
                "prompt", q.getPrompt(),
                "codeSnippet", q.getCodeSnippet() == null ? "" : q.getCodeSnippet(),
                "options", safeOptions,
                "closesAtEpochMs", closesAt.toEpochMilli(),
                "timerSeconds", timerSeconds
        ));

        scheduler.schedule(() -> {
            messagingTemplate.convertAndSend("/topic/competitions/" + competitionId, Map.of(
                    "event", "QUESTION_CLOSED",
                    "questionId", q.getId(),
                    "correctOptionId", correctOpt.getId(),
                    "explanation", q.getExplanation()
            ));
            scheduler.schedule(() -> scheduleNextQuestion(competitionId, questions, index + 1, timerSeconds), 3, TimeUnit.SECONDS);
        }, timerSeconds, TimeUnit.SECONDS);
    }

    @Transactional
    public Map<String, Object> submitAnswer(User user, Long competitionId, SubmitAnswerRequest req) {
        ActiveQuestionWindow window = activeQuestions.get(competitionId);
        if (window == null || !window.questionId().equals(req.questionId())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "No active matching question");
        }
        Instant now = Instant.now();
        if (now.isAfter(window.closesAt())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Submission window closed");
        }
        if (submissionRepository.existsByCompetitionIdAndUserIdAndQuestionId(competitionId, user.getId(), req.questionId())) {
            throw new ApiException(HttpStatus.CONFLICT, "Duplicate submission rejected");
        }

        CompetitionParticipant participant = participantRepository
                .findByCompetitionIdAndUserId(competitionId, user.getId())
                .orElseThrow(() -> new ApiException(HttpStatus.FORBIDDEN, "Join competition before submitting"));

        long responseMs = Math.max(50L, Duration.between(window.startedAt(), now).toMillis());
        boolean isCorrect = window.correctOptionId().equals(req.selectedOptionId());
        int basePoints = isCorrect ? 100 : 0;
        int speedBonus = 0;
        if (isCorrect) {
            long totalWindowMs = window.timerSeconds() * 1000L;
            double remainingRatio = Math.max(0.0, (double) (totalWindowMs - responseMs) / totalWindowMs);
            speedBonus = (int) Math.round(remainingRatio * 50.0);
        }
        int totalPoints = basePoints + speedBonus;

        submissionRepository.save(CompetitionSubmission.builder()
                .competitionId(competitionId)
                .userId(user.getId())
                .questionId(req.questionId())
                .selectedOptionId(req.selectedOptionId())
                .correct(isCorrect)
                .basePoints(basePoints)
                .speedBonus(speedBonus)
                .totalPoints(totalPoints)
                .responseTimeMs(responseMs)
                .build());

        participant.setCurrentScore(participant.getCurrentScore() + totalPoints);
        if (isCorrect) {
            participant.setCorrectCount(participant.getCorrectCount() + 1);
        }
        participant.setTotalResponseMs(participant.getTotalResponseMs() + responseMs);
        participantRepository.save(participant);

        messagingTemplate.convertAndSend("/topic/competitions/" + competitionId + "/leaderboard", getLeaderboard(competitionId));
        return Map.of("accepted", true, "isCorrect", isCorrect, "pointsEarned", totalPoints);
    }

    @Transactional
    public List<WinnerSummary> finishCompetition(Long competitionId, int totalQuestions) {
        activeQuestions.remove(competitionId);
        Competition comp = competitionRepository.findById(competitionId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Competition not found"));
        comp.setStatus("ENDED");
        comp.setEndedAt(Instant.now());
        competitionRepository.save(comp);

        List<CompetitionParticipant> ordered = participantRepository
                .findByCompetitionIdOrderByCurrentScoreDescCorrectCountDescTotalResponseMsAscJoinedAtAsc(competitionId);

        List<WinnerSummary> winners = new ArrayList<>();
        for (int i = 0; i < ordered.size(); i++) {
            CompetitionParticipant p = ordered.get(i);
            User u = userRepository.findById(p.getUserId()).orElseThrow();
            int rank = i + 1;
            int incorrect = Math.max(0, totalQuestions - p.getCorrectCount());
            double accuracy = totalQuestions > 0 ? (p.getCorrectCount() * 100.0) / totalQuestions : 0.0;

            resultRepository.save(CompetitionResult.builder()
                    .competitionId(competitionId)
                    .userId(u.getId())
                    .finalRank(rank)
                    .totalPoints(p.getCurrentScore())
                    .correctAnswers(p.getCorrectCount())
                    .incorrectAnswers(incorrect)
                    .accuracyPct(BigDecimal.valueOf(accuracy).setScale(2, RoundingMode.HALF_UP))
                    .completionTimeMs(p.getTotalResponseMs())
                    .build());

            if (rank == 1) {
                gamificationService.awardXpIdempotent(u, "ARENA_WIN", String.valueOf(competitionId), 250, "1st Place in " + comp.getTitle());
            } else {
                gamificationService.awardXpIdempotent(u, "ARENA_PARTICIPATE", String.valueOf(competitionId), 60, "Competed in " + comp.getTitle());
            }

            String nick = p.getNickname() != null ? p.getNickname() : u.getFullName();
            String charId = p.getCharacterId() != null ? p.getCharacterId() : "turbo-duck";
            winners.add(new WinnerSummary(rank, u.getId(), u.getDisplayUsername(), u.getFullName(), nick, charId,
                    p.getCurrentScore(), p.getCorrectCount(), incorrect, Math.round(accuracy * 100.0) / 100.0, p.getTotalResponseMs()));
        }

        messagingTemplate.convertAndSend("/topic/competitions/" + competitionId, Map.of(
                "event", "COMPETITION_ENDED",
                "results", winners
        ));
        return winners;
    }

    public List<LeaderboardEntry> getLeaderboard(Long competitionId) {
        List<CompetitionParticipant> ordered = participantRepository
                .findByCompetitionIdOrderByCurrentScoreDescCorrectCountDescTotalResponseMsAscJoinedAtAsc(competitionId);
        List<LeaderboardEntry> entries = new ArrayList<>();
        for (int i = 0; i < ordered.size(); i++) {
            CompetitionParticipant p = ordered.get(i);
            User u = userRepository.findById(p.getUserId()).orElse(null);
            if (u != null) {
                String nick = p.getNickname() != null ? p.getNickname() : u.getFullName();
                String charId = p.getCharacterId() != null ? p.getCharacterId() : "turbo-duck";
                entries.add(new LeaderboardEntry(i + 1, u.getId(), u.getDisplayUsername(), u.getFullName(), nick, charId,
                        p.getCurrentScore(), p.getCorrectCount(), p.getTotalResponseMs()));
            }
        }
        return entries;
    }
}
