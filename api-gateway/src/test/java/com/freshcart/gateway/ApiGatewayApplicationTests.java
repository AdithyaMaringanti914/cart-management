package com.freshcart.gateway;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.reactive.server.WebTestClient;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = {
        "eureka.client.enabled=false",
        "eureka.client.register-with-eureka=false",
        "eureka.client.fetch-registry=false"
})
class ApiGatewayApplicationTests {

    @LocalServerPort
    private int port;

    private WebTestClient webTestClient;

    private final String secret = "404E635266556A586E3272357538782F413F4428472B4B6250645367566B5970";
    private final String issuer = "FreshCart-Auth";

    @BeforeEach
    void setUp() {
        this.webTestClient = WebTestClient.bindToServer()
                .baseUrl("http://localhost:" + port)
                .build();
    }

    private String generateToken(String email, Long userId, String role) {
        SecretKey key = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        return Jwts.builder()
                .subject(email)
                .issuer(issuer)
                .claim("userId", userId)
                .claim("fullName", "Test User")
                .claim("role", role)
                .issuedAt(new Date())
                .expiration(new Date(System.currentTimeMillis() + 3600000))
                .signWith(key)
                .compact();
    }

    @Test
    @DisplayName("Actuator Health: Returns 200 UP")
    void healthCheck_ReturnsUp() {
        webTestClient.get()
                .uri("/actuator/health")
                .exchange()
                .expectStatus().isOk()
                .expectBody()
                .jsonPath("$.status").isEqualTo("UP");
    }

    @Test
    @DisplayName("CORS Preflight: Returns 200 with allowed origin for http://localhost:5173")
    void corsPreflight_ReturnsAllowedOrigin() {
        webTestClient.options()
                .uri("/api/cart")
                .header(HttpHeaders.ORIGIN, "http://localhost:5173")
                .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "GET")
                .header(HttpHeaders.ACCESS_CONTROL_REQUEST_HEADERS, "Authorization")
                .exchange()
                .expectStatus().isOk()
                .expectHeader().valueEquals(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN, "http://localhost:5173")
                .expectHeader().valueEquals(HttpHeaders.ACCESS_CONTROL_ALLOW_CREDENTIALS, "true");
    }

    @Test
    @DisplayName("JWT Security: Rejects protected route without token with 401 JSON")
    void protectedRoute_WithoutToken_Returns401Json() {
        webTestClient.get()
                .uri("/api/cart")
                .exchange()
                .expectStatus().isUnauthorized()
                .expectHeader().contentType(MediaType.APPLICATION_JSON)
                .expectBody()
                .jsonPath("$.status").isEqualTo(401)
                .jsonPath("$.error").isEqualTo("Unauthorized")
                .jsonPath("$.message").isEqualTo("Missing or invalid Authorization header")
                .jsonPath("$.path").isEqualTo("/api/cart");
    }

    @Test
    @DisplayName("JWT Security: Rejects protected route with invalid token with 401 JSON")
    void protectedRoute_WithInvalidToken_Returns401Json() {
        webTestClient.get()
                .uri("/api/cart")
                .header(HttpHeaders.AUTHORIZATION, "Bearer invalid.bogus.token")
                .exchange()
                .expectStatus().isUnauthorized()
                .expectHeader().contentType(MediaType.APPLICATION_JSON)
                .expectBody()
                .jsonPath("$.status").isEqualTo(401)
                .jsonPath("$.error").isEqualTo("Unauthorized")
                .jsonPath("$.message").isEqualTo("Invalid or expired JWT token")
                .jsonPath("$.path").isEqualTo("/api/cart");
    }

    @Test
    @DisplayName("Role Security: Rejects customer attempting to access admin route with 403 JSON")
    void adminRoute_WithCustomerToken_Returns403Json() {
        String customerToken = generateToken("customer@freshcart.com", 2L, "CUSTOMER");

        webTestClient.get()
                .uri("/api/admin/orders")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + customerToken)
                .exchange()
                .expectStatus().isForbidden()
                .expectHeader().contentType(MediaType.APPLICATION_JSON)
                .expectBody()
                .jsonPath("$.status").isEqualTo(403)
                .jsonPath("$.error").isEqualTo("Forbidden")
                .jsonPath("$.message").isEqualTo("Access denied: Administrator role required")
                .jsonPath("$.path").isEqualTo("/api/admin/orders");
    }
}
