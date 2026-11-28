package com.freshcart.user.security;

import com.freshcart.user.entity.Role;
import com.freshcart.user.entity.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import static org.junit.jupiter.api.Assertions.*;

class JwtTokenProviderTest {

    private JwtTokenProvider tokenProvider;
    private UserPrincipal userPrincipal;

    @BeforeEach
    void setUp() {
        tokenProvider = new JwtTokenProvider();
        ReflectionTestUtils.setField(tokenProvider, "jwtSecret", "FreshCartVerySecureSuperSecretKeyForTestingAtLeast256BitsLong!!");
        ReflectionTestUtils.setField(tokenProvider, "jwtExpirationInMs", 3600000L); // 1 hour
        ReflectionTestUtils.setField(tokenProvider, "jwtIssuer", "FreshCart-Auth");
        tokenProvider.init();

        User user = new User("John Doe", "john@freshcart.com", "hash", Role.CUSTOMER);
        user.setId(42L);
        userPrincipal = UserPrincipal.create(user);
    }

    @Test
    @DisplayName("generateToken and validateToken: Valid token is parsed and verified")
    void generateAndValidateToken_Success() {
        String token = tokenProvider.generateToken(userPrincipal);

        assertNotNull(token);
        assertTrue(tokenProvider.validateToken(token));
        assertEquals("john@freshcart.com", tokenProvider.getEmailFromToken(token));
        assertEquals(42L, tokenProvider.getUserIdFromToken(token));
        assertEquals("CUSTOMER", tokenProvider.getRoleFromToken(token));
    }

    @Test
    @DisplayName("validateToken: Rejects invalid or tampered token")
    void validateToken_TamperedToken_ReturnsFalse() {
        String token = tokenProvider.generateToken(userPrincipal);
        String tamperedToken = token + "xyz";

        assertFalse(tokenProvider.validateToken(tamperedToken));
    }

    @Test
    @DisplayName("validateToken: Rejects expired token")
    void validateToken_ExpiredToken_ReturnsFalse() {
        JwtTokenProvider shortLivedProvider = new JwtTokenProvider();
        ReflectionTestUtils.setField(shortLivedProvider, "jwtSecret", "FreshCartVerySecureSuperSecretKeyForTestingAtLeast256BitsLong!!");
        ReflectionTestUtils.setField(shortLivedProvider, "jwtExpirationInMs", -1000L); // expired
        ReflectionTestUtils.setField(shortLivedProvider, "jwtIssuer", "FreshCart-Auth");
        shortLivedProvider.init();

        String expiredToken = shortLivedProvider.generateToken(userPrincipal);
        assertFalse(shortLivedProvider.validateToken(expiredToken));
    }
}
