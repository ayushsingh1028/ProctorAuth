package com.proctorauth.service;

import com.proctorauth.dto.AttemptStatsDTO;
import com.proctorauth.model.*;
import com.proctorauth.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

@Service
public class AttemptService {
    @Autowired
    private AttemptRepository attemptRepository;
    @Autowired
    private QuizRepository quizRepository;
    @Autowired
    private UserRepository userRepository;

    private final TransactionTemplate transactionTemplate;

    @Autowired
    public AttemptService(PlatformTransactionManager transactionManager) {
        this.transactionTemplate = new TransactionTemplate(transactionManager);
    }

    public Attempt startAttempt(Long quizId, String username) {
        synchronized (this) {
            return transactionTemplate.execute(status -> {
                User student = userRepository.findByUsername(username).orElseThrow();
                Quiz quiz = quizRepository.findById(quizId).orElseThrow();

                // 1. Check for existing ONGOING attempt
                List<Attempt> quizAttempts = attemptRepository.findByStudentAndQuiz(student, quiz);

                Optional<Attempt> ongoing = quizAttempts.stream()
                        .filter(a -> a.getStatus() == AttemptStatus.ONGOING)
                        .findFirst();

                if (ongoing.isPresent()) {
                    return ongoing.get();
                }

                // 2. Check max attempts limit
                long completedCount = quizAttempts.stream()
                        .filter(a -> a.getStatus() == AttemptStatus.SUBMITTED
                                || a.getStatus() == AttemptStatus.DISQUALIFIED)
                        .count();

                if (completedCount >= quiz.getMaxAttempts()) {
                    throw new RuntimeException("Maximum attempts reached for this quiz.");
                }

                Attempt attempt = Attempt.builder()
                        .student(student)
                        .quiz(quiz)
                        .startTime(LocalDateTime.now())
                        .status(AttemptStatus.ONGOING)
                        .build();

                return attemptRepository.save(attempt);
            });
        }
    }

    @Transactional
    public Attempt submitAttempt(Long attemptId, Integer score) {
        Attempt attempt = attemptRepository.findById(attemptId).orElseThrow();
        System.out.println("Submitting attempt " + attemptId + " with score " + score);
        attempt.setEndTime(LocalDateTime.now());
        attempt.setScore(score);
        attempt.setStatus(AttemptStatus.SUBMITTED);
        Attempt saved = attemptRepository.save(attempt);
        System.out.println("Attempt " + attemptId + " status updated to SUBMITTED");
        return saved;
    }

    @Transactional(readOnly = true)
    public List<AttemptStatsDTO> getAttemptStatsByQuiz(Long quizId) {
        Quiz quiz = quizRepository.findById(quizId).orElseThrow();
        int totalQuestions = quiz.getQuestions() != null ? quiz.getQuestions().size() : 0;

        return attemptRepository.findByQuizId(quizId).stream()
                .map(a -> new AttemptStatsDTO(
                        a.getId(),
                        a.getStudent().getUsername(),
                        a.getStatus(),
                        a.getScore(),
                        totalQuestions,
                        a.getStartTime() != null ? a.getStartTime().toString() : null,
                        a.getEndTime() != null ? a.getEndTime().toString() : null))
                .collect(Collectors.toList());
    }
}
