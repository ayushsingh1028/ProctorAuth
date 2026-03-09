package com.proctorauth.service;

import com.proctorauth.dto.QuizDTO;
import com.proctorauth.model.Question;
import com.proctorauth.model.Quiz;
import com.proctorauth.model.User;
import com.proctorauth.repository.QuizRepository;
import com.proctorauth.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class QuizService {
        @Autowired
        private QuizRepository quizRepository;

        @Autowired
        private UserRepository userRepository;

        @Transactional
        public Quiz createQuiz(QuizDTO quizDTO, String username) {
                User teacher = userRepository.findByUsername(username)
                                .orElseThrow(() -> new RuntimeException("User not found"));

                Quiz quiz = Quiz.builder()
                                .title(quizDTO.getTitle())
                                .duration(quizDTO.getDuration())
                                .fullscreenRequired(quizDTO.isFullscreenRequired())
                                .maxViolations(quizDTO.getMaxViolations())
                                .showResults(quizDTO.isShowResults())
                                .maxAttempts(quizDTO.getMaxAttempts() != null ? quizDTO.getMaxAttempts() : 1)
                                .quizCode(UUID.randomUUID().toString().substring(0, 8).toUpperCase())
                                .teacher(teacher)
                                .build();

                List<Question> questions = quizDTO.getQuestions().stream().map(qDto -> Question.builder()
                                .text(qDto.getText())
                                .optionA(qDto.getOptionA())
                                .optionB(qDto.getOptionB())
                                .optionC(qDto.getOptionC())
                                .optionD(qDto.getOptionD())
                                .correctOption(qDto.getCorrectOption())
                                .quiz(quiz)
                                .build()).collect(Collectors.toList());

                quiz.setQuestions(questions);
                return quizRepository.save(quiz);
        }

        public List<Quiz> getQuizzesByTeacher(String username) {
                // Simple implementation: return all for now or filter by teacher if repo
                // supported it.
                // Let's assume we want to filter in a real scenario.
                return quizRepository.findAll().stream()
                                .filter(q -> q.getTeacher().getUsername().equals(username))
                                .collect(Collectors.toList());
        }

        public Quiz getQuizByCode(String code) {
                return quizRepository.findByQuizCode(code)
                                .orElseThrow(() -> new RuntimeException("Quiz not found"));
        }

        public void deleteQuiz(Long id) {
                quizRepository.deleteById(id);
        }

        @Transactional
        public Quiz updateQuiz(Long id, QuizDTO quizDTO) {
                Quiz quiz = quizRepository.findById(id)
                                .orElseThrow(() -> new RuntimeException("Quiz not found"));

                quiz.setTitle(quizDTO.getTitle());
                quiz.setDuration(quizDTO.getDuration());
                quiz.setFullscreenRequired(quizDTO.isFullscreenRequired());
                quiz.setMaxViolations(quizDTO.getMaxViolations());
                quiz.setShowResults(quizDTO.isShowResults());
                quiz.setMaxAttempts(quizDTO.getMaxAttempts() != null ? quizDTO.getMaxAttempts() : 1);

                return quizRepository.save(quiz);
        }
}
