package com.skillbank;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.test.context.ActiveProfiles;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;

/**
 * Critical authentication, authorization and privacy rules, tested over real HTTP
 * against an isolated in-memory database (dev profile).
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("dev")
class ApiSecurityIntegrationTest {

    @Autowired
    private TestRestTemplate rest;

    @Autowired
    private ObjectMapper objectMapper;

    private static final String PASSWORD = "Password@123";

    @Test
    void unverifiedStudentsAreBlockedAndDataIsNotAccessibleToOthers() throws Exception {
        String suffix = String.valueOf(System.nanoTime());
        String emailA = "junit.a." + suffix + "@uni.test";
        String emailB = "junit.b." + suffix + "@uni.test";

        JsonNode a = register("JUnit A", emailA, "JA" + suffix.substring(0, 5));
        JsonNode b = register("JUnit B", emailB, "JB" + suffix.substring(0, 5));
        String tokenA = a.get("token").asText();
        String tokenB = b.get("token").asText();
        long idA = a.get("user").get("id").asLong();
        long idB = b.get("user").get("id").asLong();

        assertEquals(403, get("/api/posts/feed", tokenA).getStatusCode().value(),
                "unverified students cannot use the feed");

        String adminToken = login("admin@skillbank.local", "Admin@12345");
        assertNotNull(adminToken);
        assertEquals(200, patch("/api/admin/students/" + idA + "/status", adminToken,
                Map.of("status", "VERIFIED")).getStatusCode().value());
        assertEquals(200, patch("/api/admin/students/" + idB + "/status", adminToken,
                Map.of("status", "VERIFIED")).getStatusCode().value());

        assertEquals(200, get("/api/posts/feed", tokenA).getStatusCode().value());

        long privatePost = post("/api/posts", tokenA,
                Map.of("content", "private " + suffix, "visibility", "PRIVATE"), 201).get("id").asLong();
        assertEquals(403, get("/api/posts/" + privatePost, tokenB).getStatusCode().value(),
                "a private post must stay private");
        post("/api/posts/" + privatePost + "/comments", tokenB,
                Map.of("content", "intrusion"), 403);

        long publicPost = post("/api/posts", tokenA,
                Map.of("content", "public " + suffix, "visibility", "PUBLIC"), 201).get("id").asLong();
        assertEquals(403, put("/api/posts/" + publicPost, tokenB,
                Map.of("content", "edited by someone else", "visibility", "PUBLIC")).getStatusCode().value(),
                "only the author can edit a post");
        assertEquals(403, delete("/api/posts/" + publicPost, tokenB).getStatusCode().value(),
                "only the author can delete a post");

        assertEquals(403, get("/api/admin/stats", tokenA).getStatusCode().value(),
                "students cannot reach the admin API");
        assertEquals(401, get("/api/auth/me", "not-a-real-token").getStatusCode().value());
        assertEquals(200, get("/api/auth/me", tokenA).getStatusCode().value());
    }

    private JsonNode register(String name, String email, String studentId) throws Exception {
        ResponseEntity<String> response = rest.postForEntity("/api/auth/register",
                jsonEntity(null, Map.of(
                        "fullName", name,
                        "email", email,
                        "studentId", studentId,
                        "university", "JUnit University",
                        "department", "Computer Science",
                        "semester", 2,
                        "password", PASSWORD,
                        "confirmPassword", PASSWORD)),
                String.class);
        assertEquals(201, response.getStatusCode().value(), response.getBody());
        return objectMapper.readTree(response.getBody());
    }

    private String login(String email, String password) throws Exception {
        ResponseEntity<String> response = rest.postForEntity("/api/auth/login",
                jsonEntity(null, Map.of("email", email, "password", password)), String.class);
        assertEquals(200, response.getStatusCode().value(), response.getBody());
        return objectMapper.readTree(response.getBody()).get("token").asText();
    }

    private JsonNode post(String path, String token, Object body, int expected) throws Exception {
        ResponseEntity<String> response = rest.postForEntity(path, jsonEntity(token, body), String.class);
        assertEquals(expected, response.getStatusCode().value(), response.getBody());
        return response.getBody() == null ? objectMapper.createObjectNode()
                : objectMapper.readTree(response.getBody());
    }

    private ResponseEntity<String> put(String path, String token, Object body) {
        return rest.exchange(path, HttpMethod.PUT, jsonEntity(token, body), String.class);
    }

    private ResponseEntity<String> patch(String path, String token, Object body) {
        return rest.exchange(path, HttpMethod.PATCH, jsonEntity(token, body), String.class);
    }

    private ResponseEntity<String> delete(String path, String token) {
        return rest.exchange(path, HttpMethod.DELETE, jsonEntity(token, null), String.class);
    }

    private ResponseEntity<String> get(String path, String token) {
        return rest.exchange(path, HttpMethod.GET, jsonEntity(token, null), String.class);
    }

    private HttpEntity<Object> jsonEntity(String token, Object body) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        if (token != null) {
            headers.setBearerAuth(token);
        }
        return new HttpEntity<>(body, headers);
    }
}
