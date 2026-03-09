package com.proctorauth.controller;

import com.proctorauth.dto.QuestionDTO;
import com.proctorauth.service.GeminiService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/ai")
public class AIController {

    @Autowired
    private GeminiService geminiService;

    @PostMapping("/generate")
    @PreAuthorize("hasRole('TEACHER')")
    public ResponseEntity<List<QuestionDTO>> generateQuestions(@RequestBody Map<String, String> request) {
        String input = request.get("input");
        if (input == null || input.trim().isEmpty()) {
            return ResponseEntity.badRequest().build();
        }
        return ResponseEntity.ok(geminiService.generateQuestions(input));
    }
}
