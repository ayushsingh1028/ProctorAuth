package com.proctorauth.service;

import com.proctorauth.model.Attempt;
import com.proctorauth.model.Quiz;
import com.proctorauth.model.Violation;
import com.proctorauth.repository.AttemptRepository;
import com.proctorauth.repository.ViolationRepository;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.List;

@Service
public class ExcelExportService {

    @Autowired
    private AttemptRepository attemptRepository;

    @Autowired
    private ViolationRepository violationRepository;

    public byte[] exportQuizToExcel(Quiz quiz) throws IOException {
        List<Attempt> attempts = attemptRepository.findByQuizId(quiz.getId());

        try (Workbook workbook = new XSSFWorkbook()) {
            Sheet sheet = workbook.createSheet("Quiz Results");

            // Creation of Header Row
            Row headerRow = sheet.createRow(0);
            String[] columns = { "Student Name", "Email", "Status", "Score", "Total Questions", "Violations Count",
                    "Started At", "Ended At" };

            CellStyle headerCellStyle = workbook.createCellStyle();
            Font headerFont = workbook.createFont();
            headerFont.setBold(true);
            headerFont.setColor(IndexedColors.WHITE.getIndex());
            headerCellStyle.setFont(headerFont);
            headerCellStyle.setFillForegroundColor(IndexedColors.INDIGO.getIndex());
            headerCellStyle.setFillPattern(FillPatternType.SOLID_FOREGROUND);

            for (int i = 0; i < columns.length; i++) {
                Cell cell = headerRow.createCell(i);
                cell.setCellValue(columns[i]);
                cell.setCellStyle(headerCellStyle);
            }

            // Fill Data Rows
            int rowNum = 1;
            for (Attempt attempt : attempts) {
                Row row = sheet.createRow(rowNum++);
                row.createCell(0).setCellValue(attempt.getStudent().getUsername());
                row.createCell(1).setCellValue(attempt.getStudent().getEmail());
                row.createCell(2).setCellValue(attempt.getStatus().toString());
                row.createCell(3).setCellValue(attempt.getScore() != null ? attempt.getScore() : 0);
                row.createCell(4).setCellValue(quiz.getQuestions().size());

                List<Violation> violations = violationRepository.findByAttempt(attempt);
                row.createCell(5).setCellValue(violations.size());

                row.createCell(6)
                        .setCellValue(attempt.getStartTime() != null ? attempt.getStartTime().toString() : "N/A");
                row.createCell(7).setCellValue(attempt.getEndTime() != null ? attempt.getEndTime().toString() : "N/A");
            }

            // Resize columns to fit content
            for (int i = 0; i < columns.length; i++) {
                sheet.autoSizeColumn(i);
            }

            ByteArrayOutputStream out = new ByteArrayOutputStream();
            workbook.write(out);
            return out.toByteArray();
        }
    }
}
