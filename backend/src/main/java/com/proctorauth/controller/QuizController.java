package com.proctorauth.controller;

import com.proctorauth.dto.QuizDTO;
import com.proctorauth.service.QuizService;
import com.proctorauth.service.ExcelExportService;
import com.proctorauth.repository.QuizRepository;
import com.proctorauth.model.Quiz;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;

@RestController
@RequestMapping("/api/quizzes")
public class QuizController {
    @Autowired
    private QuizService quizService;

    @Autowired
    private ExcelExportService excelExportService;

    @Autowired
    private QuizRepository quizRepository;

    @PostMapping
    @PreAuthorize("hasRole('TEACHER')")
    public ResponseEntity<?> createQuiz(@RequestBody QuizDTO quizDTO, Principal principal) {
        return ResponseEntity.ok(quizService.createQuiz(quizDTO, principal.getName()));
    }

    @GetMapping("/teacher")
    @PreAuthorize("hasRole('TEACHER')")
    public ResponseEntity<?> getTeacherQuizzes(Principal principal) {
        return ResponseEntity.ok(quizService.getQuizzesByTeacher(principal.getName()));
    }

    @GetMapping("/join/{code}")
    @PreAuthorize("hasRole('STUDENT')")
    public ResponseEntity<?> getQuizForStudent(@PathVariable String code) {
        return ResponseEntity.ok(quizService.getQuizByCode(code));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('TEACHER')")
    public ResponseEntity<?> deleteQuiz(@PathVariable Long id) {
        quizService.deleteQuiz(id);
        return ResponseEntity.ok("Quiz deleted successfully");
    }

    @GetMapping("/{id}/export")
    @PreAuthorize("hasRole('TEACHER')")
    public ResponseEntity<byte[]> exportQuiz(@PathVariable Long id) {
        Quiz quiz = quizRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Quiz not found"));

        try {
            byte[] excelContent = excelExportService.exportQuizToExcel(quiz);

            String fileName = "Quiz_Report_" + quiz.getQuizCode() + ".xlsx";

            return ResponseEntity.ok()
                    .header(org.springframework.http.HttpHeaders.CONTENT_DISPOSITION,
                            "attachment; filename=" + fileName)
                    .contentType(org.springframework.http.MediaType
                            .parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                    .body(excelContent);
        } catch (java.io.IOException e) {
            return ResponseEntity.internalServerError().build();
        }
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('TEACHER')")
    public ResponseEntity<?> updateQuiz(@PathVariable Long id, @RequestBody QuizDTO quizDTO) {
        return ResponseEntity.ok(quizService.updateQuiz(id, quizDTO));
    }
}
