package com.proctorauth.dto;

import lombok.Data;
import java.util.List;

@Data
public class QuizDTO {
    private Long id;
    private String title;
    private Integer duration;
    private boolean fullscreenRequired;
    private Integer maxViolations;
    private boolean showResults;
    private String quizCode;
    private Integer maxAttempts;
    private List<QuestionDTO> questions;
}
