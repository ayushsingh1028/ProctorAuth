package com.proctorauth.controller;

import com.proctorauth.dto.ViolationDTO;
import com.proctorauth.model.Attempt;
import com.proctorauth.model.AttemptStatus;
import com.proctorauth.model.Violation;
import com.proctorauth.repository.AttemptRepository;
import com.proctorauth.repository.ViolationRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.SendTo;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Controller;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Controller
@RestController
@RequestMapping("/api/violations")
public class ViolationController {

    @Autowired
    private ViolationRepository violationRepository;

    @Autowired
    private AttemptRepository attemptRepository;

    /**
     * WebSocket handler: receives a violation event from a student,
     * persists it, and broadcasts the enriched DTO to /topic/alerts.
     * 
     * NOTE: studentName is already provided by the frontend (from JWT-decoded
     * user).
     * We use it directly instead of lazy-loading attempt.student, which avoids
     * LazyInitializationException outside a JPA transaction.
     */
    @MessageMapping("/violation")
    @SendTo("/topic/alerts")
    @Transactional
    public ViolationDTO reportViolation(ViolationDTO violationDTO) {
        // Find the attempt - eagerly joined via JPQL to avoid lazy loading issues
        Attempt attempt = attemptRepository.findById(violationDTO.getAttemptId())
                .orElse(null);

        if (attempt == null) {
            // Still broadcast the event even if attempt lookup fails,
            // so the teacher dashboard is never left in the dark
            violationDTO.setTimestamp(LocalDateTime.now().toString());
            return violationDTO;
        }

        // Persist the violation
        Violation violation = Violation.builder()
                .attempt(attempt)
                .type(violationDTO.getType())
                .timestamp(LocalDateTime.now())
                .build();
        violationRepository.save(violation);

        // Populate quizId for the broadcasted DTO
        violationDTO.setQuizId(attempt.getQuiz().getId());

        // Auto-disqualify if max violations exceeded
        long violationCount = violationRepository.findByAttempt(attempt).size();
        if (violationCount >= attempt.getQuiz().getMaxViolations()) {
            attempt.setStatus(AttemptStatus.DISQUALIFIED);
            attempt.setEndTime(LocalDateTime.now());
            attemptRepository.save(attempt);
        }

        // studentName is already set by the frontend from the logged-in user token
        // Just ensure the timestamp is set server-side
        violationDTO.setTimestamp(violation.getTimestamp().toString());

        return violationDTO;
    }

    /**
     * REST endpoint for the teacher's Live Monitor to fetch all historical
     * violations for a quiz when the page loads.
     */
    @GetMapping("/quiz/{quizId}")
    @PreAuthorize("hasRole('TEACHER')")
    @Transactional(readOnly = true)
    public ResponseEntity<List<ViolationDTO>> getViolationsForQuiz(@PathVariable Long quizId) {
        List<Attempt> attempts = attemptRepository.findAll().stream()
                .filter(a -> a.getQuiz() != null && a.getQuiz().getId().equals(quizId))
                .collect(Collectors.toList());

        List<ViolationDTO> dtos = attempts.stream()
                .flatMap(attempt -> violationRepository.findByAttempt(attempt).stream()
                        .map(v -> {
                            ViolationDTO dto = new ViolationDTO();
                            dto.setAttemptId(attempt.getId());
                            dto.setQuizId(quizId);
                            dto.setStudentName(attempt.getStudent().getUsername());
                            dto.setType(v.getType());
                            dto.setTimestamp(v.getTimestamp().toString());
                            return dto;
                        }))
                .collect(Collectors.toList());

        return ResponseEntity.ok(dtos);
    }
}
