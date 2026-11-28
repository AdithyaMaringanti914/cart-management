package com.freshcart.gateway.filter;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.mock.http.server.reactive.MockServerHttpRequest;
import org.springframework.mock.web.server.MockServerWebExchange;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class CorrelationIdFilterTest {

    private final CorrelationIdFilter filter = new CorrelationIdFilter();

    @Test
    @DisplayName("filter: Generates new correlation ID when missing")
    void filter_GeneratesNewCorrelationIdWhenMissing() {
        MockServerHttpRequest request = MockServerHttpRequest.get("/api/products").build();
        MockServerWebExchange exchange = MockServerWebExchange.from(request);

        GatewayFilterChain chain = mock(GatewayFilterChain.class);
        when(chain.filter(any(ServerWebExchange.class))).thenAnswer(invocation -> {
            ServerWebExchange ex = invocation.getArgument(0);
            String cid = ex.getRequest().getHeaders().getFirst(CorrelationIdFilter.CORRELATION_ID_HEADER);
            assertNotNull(cid, "Correlation ID must be added to request");
            assertFalse(cid.isEmpty());
            return Mono.empty();
        });

        filter.filter(exchange, chain).block();
        verify(chain, times(1)).filter(any(ServerWebExchange.class));
    }

    @Test
    @DisplayName("filter: Preserves existing correlation ID")
    void filter_PreservesExistingCorrelationId() {
        String existingCid = "CUSTOM-CORRELATION-12345";
        MockServerHttpRequest request = MockServerHttpRequest.get("/api/products")
                .header(CorrelationIdFilter.CORRELATION_ID_HEADER, existingCid)
                .build();
        MockServerWebExchange exchange = MockServerWebExchange.from(request);

        GatewayFilterChain chain = mock(GatewayFilterChain.class);
        when(chain.filter(any(ServerWebExchange.class))).thenAnswer(invocation -> {
            ServerWebExchange ex = invocation.getArgument(0);
            String cid = ex.getRequest().getHeaders().getFirst(CorrelationIdFilter.CORRELATION_ID_HEADER);
            assertEquals(existingCid, cid);
            return Mono.empty();
        });

        filter.filter(exchange, chain).block();
        verify(chain, times(1)).filter(any(ServerWebExchange.class));
    }

    @Test
    @DisplayName("getOrder: Precedence is -20")
    void getOrder_ReturnsMinus20() {
        assertEquals(-20, filter.getOrder());
    }
}
