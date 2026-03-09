package com.proctorauth.dto;

import com.proctorauth.model.ViolationType;
import lombok.Data;

@Data
public class ViolationDTO {
    private Long attemptId;
    private Long quizId;
    private String studentName;
    private ViolationType type;
    private String timestamp;
}
