package com.freshcart.gateway.filter;

import com.freshcart.gateway.security.JwtUtils;
import io.jsonwebtoken.Claims;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.mock.http.server.reactive.MockServerHttpRequest;
import org.springframework.mock.web.server.MockServerWebExchange;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class JwtAuthenticationFilterTest {

    private JwtUtils jwtUtils;
    private JwtAuthenticationFilter filter;
    private GatewayFilterChain chain;

    @BeforeEach
    void setUp() {
        jwtUtils = mock(JwtUtils.class);
        filter = new JwtAuthenticationFilter(jwtUtils);
        chain = mock(GatewayFilterChain.class);
        when(chain.filter(any(ServerWebExchange.class))).thenReturn(Mono.empty());
    }

    @Test
    @DisplayName("filter: Allows CORS OPTIONS preflight without token")
    void filter_OptionsRequest_Allowed() {
        MockServerHttpRequest request = MockServerHttpRequest.method(HttpMethod.OPTIONS, "/api/cart").build();
        MockServerWebExchange exchange = MockServerWebExchange.from(request);

        filter.filter(exchange, chain).block();

        verify(chain, times(1)).filter(exchange);
    }

    @Test
    @DisplayName("filter: Allows public auth endpoints without token")
    void filter_PublicAuth_Allowed() {
        MockServerHttpRequest request = MockServerHttpRequest.post("/api/auth/login").build();
        MockServerWebExchange exchange = MockServerWebExchange.from(request);

        filter.filter(exchange, chain).block();

        verify(chain, times(1)).filter(exchange);
    }

    @Test
    @DisplayName("filter: Allows public product browsing without token")
    void filter_PublicProductGet_Allowed() {
        MockServerHttpRequest request = MockServerHttpRequest.get("/api/products").build();
        MockServerWebExchange exchange = MockServerWebExchange.from(request);

        filter.filter(exchange, chain).block();

        verify(chain, times(1)).filter(exchange);
    }

    @Test
    @DisplayName("filter: Rejects protected endpoint when token is missing with 401")
    void filter_MissingToken_Returns401() {
        MockServerHttpRequest request = MockServerHttpRequest.get("/api/cart").build();
        MockServerWebExchange exchange = MockServerWebExchange.from(request);

        filter.filter(exchange, chain).block();

        assertEquals(HttpStatus.UNAUTHORIZED, exchange.getResponse().getStatusCode());
        verify(chain, never()).filter(any(ServerWebExchange.class));
    }

    @Test
    @DisplayName("filter: Rejects protected endpoint when token is invalid with 401")
    void filter_InvalidToken_Returns401() {
        MockServerHttpRequest request = MockServerHttpRequest.get("/api/cart")
                .header(HttpHeaders.AUTHORIZATION, "Bearer invalid.jwt.token")
                .build();
        MockServerWebExchange exchange = MockServerWebExchange.from(request);

        when(jwtUtils.validateToken("invalid.jwt.token")).thenReturn(false);

        filter.filter(exchange, chain).block();

        assertEquals(HttpStatus.UNAUTHORIZED, exchange.getResponse().getStatusCode());
        verify(chain, never()).filter(any(ServerWebExchange.class));
    }

    @Test
    @DisplayName("filter: Allows customer on cart endpoint and enriches headers")
    void filter_ValidCustomerToken_EnrichesHeaders() {
        MockServerHttpRequest request = MockServerHttpRequest.get("/api/cart")
                .header(HttpHeaders.AUTHORIZATION, "Bearer valid.token")
                .build();
        MockServerWebExchange exchange = MockServerWebExchange.from(request);

        when(jwtUtils.validateToken("valid.token")).thenReturn(true);
        Claims claims = mock(Claims.class);
        when(claims.getSubject()).thenReturn("customer@freshcart.com");
        when(claims.get("userId")).thenReturn(100L);
        when(claims.get("role", String.class)).thenReturn("CUSTOMER");
        when(jwtUtils.getClaimsFromToken("valid.token")).thenReturn(claims);

        when(chain.filter(any(ServerWebExchange.class))).thenAnswer(inv -> {
            ServerWebExchange ex = inv.getArgument(0);
            assertEquals("100", ex.getRequest().getHeaders().getFirst("X-User-Id"));
            assertEquals("customer@freshcart.com", ex.getRequest().getHeaders().getFirst("X-User-Email"));
            assertEquals("CUSTOMER", ex.getRequest().getHeaders().getFirst("X-User-Role"));
            return Mono.empty();
        });

        filter.filter(exchange, chain).block();

        verify(chain, times(1)).filter(any(ServerWebExchange.class));
    }

    @Test
    @DisplayName("filter: Forbids CUSTOMER role from accessing admin endpoint with 403")
    void filter_CustomerAccessingAdmin_Returns403() {
        MockServerHttpRequest request = MockServerHttpRequest.get("/api/admin/orders")
                .header(HttpHeaders.AUTHORIZATION, "Bearer customer.token")
                .build();
        MockServerWebExchange exchange = MockServerWebExchange.from(request);

        when(jwtUtils.validateToken("customer.token")).thenReturn(true);
        Claims claims = mock(Claims.class);
        when(claims.getSubject()).thenReturn("customer@freshcart.com");
        when(claims.get("userId")).thenReturn(100L);
        when(claims.get("role", String.class)).thenReturn("CUSTOMER");
        when(jwtUtils.getClaimsFromToken("customer.token")).thenReturn(claims);

        filter.filter(exchange, chain).block();

        assertEquals(HttpStatus.FORBIDDEN, exchange.getResponse().getStatusCode());
        verify(chain, never()).filter(any(ServerWebExchange.class));
    }

    @Test
    @DisplayName("filter: Allows ADMIN role to access admin endpoint")
    void filter_AdminAccessingAdmin_Allowed() {
        MockServerHttpRequest request = MockServerHttpRequest.get("/api/admin/orders")
                .header(HttpHeaders.AUTHORIZATION, "Bearer admin.token")
                .build();
        MockServerWebExchange exchange = MockServerWebExchange.from(request);

        when(jwtUtils.validateToken("admin.token")).thenReturn(true);
        Claims claims = mock(Claims.class);
        when(claims.getSubject()).thenReturn("admin@freshcart.com");
        when(claims.get("userId")).thenReturn(1L);
        when(claims.get("role", String.class)).thenReturn("ADMIN");
        when(jwtUtils.getClaimsFromToken("admin.token")).thenReturn(claims);

        filter.filter(exchange, chain).block();

        verify(chain, times(1)).filter(any(ServerWebExchange.class));
    }
}
