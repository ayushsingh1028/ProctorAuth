package com.proctorauth.controller;

import com.proctorauth.dto.AttemptStatsDTO;
import com.proctorauth.service.AttemptService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;

@RestController
@RequestMapping("/api/attempts")
public class AttemptController {
    @Autowired
    private AttemptService attemptService;

    @PostMapping("/start/{quizId}")
    @PreAuthorize("hasRole('STUDENT')")
    public ResponseEntity<?> startAttempt(@PathVariable Long quizId, Principal principal) {
        return ResponseEntity.ok(attemptService.startAttempt(quizId, principal.getName()));
    }

    @PostMapping("/submit/{attemptId}")
    @PreAuthorize("hasRole('STUDENT')")
    public ResponseEntity<?> submitAttempt(@PathVariable Long attemptId,
            @RequestBody com.proctorauth.dto.SubmitQuizRequest request) {
        return ResponseEntity.ok(attemptService.submitAttempt(attemptId, request.getScore()));
    }

    /**
     * Returns all attempt stats for a given quiz — used by the teacher dashboard
     * to see who has submitted, who is still taking the quiz, and each student's
     * score.
     */
    @GetMapping("/quiz/{quizId}/stats")
    @PreAuthorize("hasRole('TEACHER')")
    public ResponseEntity<List<AttemptStatsDTO>> getQuizAttemptStats(@PathVariable Long quizId) {
        return ResponseEntity.ok(attemptService.getAttemptStatsByQuiz(quizId));
    }
}
