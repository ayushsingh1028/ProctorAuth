package com.proctorauth.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.proctorauth.dto.QuestionDTO;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class GeminiService {

    @Value("${gemini.api.key}")
    private String apiKey;

    private final RestTemplate restTemplate = new RestTemplate();
    private final ObjectMapper objectMapper = new ObjectMapper();

    private static final String GEMINI_API_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=";

    public List<QuestionDTO> generateQuestions(String input) {
        String url = GEMINI_API_URL + apiKey;

        String prompt = "Generate 10 multiple choice questions based on the following text. " +
                "Return the response as a valid JSON array of objects. " +
                "Each object MUST have the following fields: 'text', 'optionA', 'optionB', 'optionC', 'optionD', and 'correctOption' (which should be 'A', 'B', 'C', or 'D'). "
                +
                "Do NOT include any markdown formatting like ```json or any other text before or after the JSON. " +
                "Input text: " + input;

        Map<String, Object> requestBody = new HashMap<>();
        List<Map<String, Object>> contents = new ArrayList<>();
        Map<String, Object> content = new HashMap<>();
        List<Map<String, Object>> parts = new ArrayList<>();
        Map<String, Object> part = new HashMap<>();
        part.put("text", prompt);
        parts.add(part);
        content.put("parts", parts);
        contents.add(content);
        requestBody.put("contents", contents);

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);

        HttpEntity<Map<String, Object>> entity = new HttpEntity<>(requestBody, headers);

        try {
            String response = restTemplate.postForObject(url, entity, String.class);
            return parseGeminiResponse(response);
        } catch (Exception e) {
            e.printStackTrace();
            throw new RuntimeException("Failed to generate questions: " + e.getMessage());
        }
    }

    private List<QuestionDTO> parseGeminiResponse(String response) {
        try {
            JsonNode root = objectMapper.readTree(response);
            String rawJson = root.path("candidates").get(0).path("content").path("parts").get(0).path("text").asText();

            // Clean up markdown if AI ignored the instructions
            rawJson = rawJson.trim();
            if (rawJson.startsWith("```json")) {
                rawJson = rawJson.substring(7);
            }
            if (rawJson.endsWith("```")) {
                rawJson = rawJson.substring(0, rawJson.length() - 3);
            }
            rawJson = rawJson.trim();

            return objectMapper.readValue(rawJson, new TypeReference<List<QuestionDTO>>() {
            });
        } catch (Exception e) {
            e.printStackTrace();
            throw new RuntimeException("Error parsing AI response: " + e.getMessage());
        }
    }
}
