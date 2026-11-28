package com.freshcart.gateway.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;

import static org.junit.jupiter.api.Assertions.*;

class JwtUtilsTest {

    private JwtUtils jwtUtils;
    private final String secret = "404E635266556A586E3272357538782F413F4428472B4B6250645367566B5970";
    private final String issuer = "FreshCart-Auth";

    @BeforeEach
    void setUp() {
        jwtUtils = new JwtUtils();
        ReflectionTestUtils.setField(jwtUtils, "jwtSecret", secret);
        ReflectionTestUtils.setField(jwtUtils, "jwtIssuer", issuer);
        jwtUtils.init();
    }

    private String createTestToken(String email, Long userId, String role, long validityMs) {
        SecretKey key = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        Date now = new Date();
        Date expiry = new Date(now.getTime() + validityMs);

        return Jwts.builder()
                .subject(email)
                .issuer(issuer)
                .claim("userId", userId)
                .claim("fullName", "Test User")
                .claim("role", role)
                .issuedAt(now)
                .expiration(expiry)
                .signWith(key)
                .compact();
    }

    @Test
    @DisplayName("validateToken: Successfully validates valid token and retrieves claims")
    void validateToken_ValidToken_ReturnsTrue() {
        String token = createTestToken("customer@freshcart.com", 100L, "CUSTOMER", 3600000);

        assertTrue(jwtUtils.validateToken(token));

        Claims claims = jwtUtils.getClaimsFromToken(token);
        assertEquals("customer@freshcart.com", claims.getSubject());
        assertEquals(100, claims.get("userId", Number.class).longValue());
        assertEquals("CUSTOMER", claims.get("role", String.class));
    }

    @Test
    @DisplayName("validateToken: Rejects expired token")
    void validateToken_ExpiredToken_ReturnsFalse() {
        String expiredToken = createTestToken("customer@freshcart.com", 100L, "CUSTOMER", -1000);

        assertFalse(jwtUtils.validateToken(expiredToken));
    }

    @Test
    @DisplayName("validateToken: Rejects token signed with different key")
    void validateToken_WrongKey_ReturnsFalse() {
        SecretKey badKey = Keys.hmacShaKeyFor("DifferentSecretKeyMustBe32BytesLongHere!!".getBytes(StandardCharsets.UTF_8));
        String forgedToken = Jwts.builder()
                .subject("hacker@freshcart.com")
                .issuer(issuer)
                .claim("role", "ADMIN")
                .signWith(badKey)
                .compact();

        assertFalse(jwtUtils.validateToken(forgedToken));
    }

    @Test
    @DisplayName("validateToken: Rejects malformed token")
    void validateToken_MalformedToken_ReturnsFalse() {
        assertFalse(jwtUtils.validateToken("not.a.valid.jwt.token"));
        assertFalse(jwtUtils.validateToken(""));
    }
}
