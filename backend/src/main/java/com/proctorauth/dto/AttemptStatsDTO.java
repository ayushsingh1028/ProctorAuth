package com.proctorauth.dto;

import com.proctorauth.model.AttemptStatus;
import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class AttemptStatsDTO {
    private Long attemptId;
    private String studentName;
    private AttemptStatus status;
    private Integer score;
    private Integer totalQuestions;
    private String startTime;
    private String endTime;
}
