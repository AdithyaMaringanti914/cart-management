package com.freshcart.user.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.freshcart.user.dto.request.UpdateProfileRequest;
import com.freshcart.user.dto.request.UpdateRoleRequest;
import com.freshcart.user.dto.request.UpdateStatusRequest;
import com.freshcart.user.dto.response.PagedResponse;
import com.freshcart.user.dto.response.UserResponse;
import com.freshcart.user.entity.Role;
import com.freshcart.user.entity.User;
import com.freshcart.user.exception.GlobalExceptionHandler;
import com.freshcart.user.exception.UnauthorizedAccessException;
import com.freshcart.user.exception.UserNotFoundException;
import com.freshcart.user.security.UserPrincipal;
import com.freshcart.user.service.UserService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.core.MethodParameter;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableHandlerMethodArgumentResolver;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.bind.support.WebDataBinderFactory;
import org.springframework.web.context.request.NativeWebRequest;
import org.springframework.web.method.support.HandlerMethodArgumentResolver;
import org.springframework.web.method.support.ModelAndViewContainer;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@ExtendWith(MockitoExtension.class)
class UserControllerTest {

    private MockMvc mockMvc;
    private ObjectMapper objectMapper;

    @Mock
    private UserService userService;

    @InjectMocks
    private UserController userController;

    private UserPrincipal testPrincipal;
    private UserResponse testUserResponse;

    @BeforeEach
    void setUp() {
        User user = new User("Jane Customer", "jane@freshcart.com", "hash", Role.CUSTOMER);
        user.setId(7L);
        testPrincipal = UserPrincipal.create(user);

        testUserResponse = new UserResponse(
                7L, "Jane Customer", "jane@freshcart.com", Role.CUSTOMER, true,
                OffsetDateTime.now(ZoneOffset.UTC), OffsetDateTime.now(ZoneOffset.UTC)
        );

        // Custom resolver to mock @AuthenticationPrincipal in standalone setup
        HandlerMethodArgumentResolver authPrincipalResolver = new HandlerMethodArgumentResolver() {
            @Override
            public boolean supportsParameter(MethodParameter parameter) {
                return parameter.hasParameterAnnotation(AuthenticationPrincipal.class);
            }

            @Override
            public Object resolveArgument(MethodParameter parameter, ModelAndViewContainer mavContainer,
                                          NativeWebRequest webRequest, WebDataBinderFactory binderFactory) {
                return testPrincipal;
            }
        };

        mockMvc = MockMvcBuilders.standaloneSetup(userController)
                .setCustomArgumentResolvers(authPrincipalResolver, new PageableHandlerMethodArgumentResolver())
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();

        objectMapper = new ObjectMapper();
    }

    @Test
    @DisplayName("GET /api/users/me: Returns current authenticated user profile")
    void getCurrentUser_Success() throws Exception {
        when(userService.getProfile(7L)).thenReturn(testUserResponse);

        mockMvc.perform(get("/api/users/me"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(7))
                .andExpect(jsonPath("$.fullName").value("Jane Customer"))
                .andExpect(jsonPath("$.email").value("jane@freshcart.com"));
    }

    @Test
    @DisplayName("PUT /api/users/me: Updates profile and returns updated response")
    void updateCurrentUser_Success() throws Exception {
        UpdateProfileRequest request = new UpdateProfileRequest("Jane Doe Updated");
        UserResponse updatedResponse = new UserResponse(
                7L, "Jane Doe Updated", "jane@freshcart.com", Role.CUSTOMER, true,
                OffsetDateTime.now(ZoneOffset.UTC), OffsetDateTime.now(ZoneOffset.UTC)
        );

        when(userService.updateProfile(eq(7L), any(UpdateProfileRequest.class))).thenReturn(updatedResponse);

        mockMvc.perform(put("/api/users/me")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fullName").value("Jane Doe Updated"));
    }

    @Test
    @DisplayName("GET /api/users/{id}: Returns user by id")
    void getUserById_Success() throws Exception {
        when(userService.getUserById(eq(7L), any(UserPrincipal.class))).thenReturn(testUserResponse);

        mockMvc.perform(get("/api/users/7"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(7));
    }

    @Test
    @DisplayName("GET /api/users/{id}: Returns 403 when customer tries to access another user")
    void getUserById_Unauthorized_Returns403() throws Exception {
        when(userService.getUserById(eq(99L), any(UserPrincipal.class)))
                .thenThrow(new UnauthorizedAccessException("You do not have permission to view this user profile"));

        mockMvc.perform(get("/api/users/99"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403))
                .andExpect(jsonPath("$.error").value("Forbidden"));
    }

    @Test
    @DisplayName("GET /api/users: Admin lists all users with pagination")
    void getAllUsers_Success() throws Exception {
        PagedResponse<UserResponse> pagedResponse = new PagedResponse<>(
                List.of(testUserResponse), 0, 10, 1, 1, true
        );

        when(userService.getAllUsers(any(Pageable.class))).thenReturn(pagedResponse);

        mockMvc.perform(get("/api/users?page=0&size=10"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].email").value("jane@freshcart.com"));
    }

    @Test
    @DisplayName("PUT /api/users/{id}/status: Admin updates user status")
    void updateUserStatus_Success() throws Exception {
        UpdateStatusRequest request = new UpdateStatusRequest(false);
        testUserResponse.setEnabled(false);

        when(userService.updateUserStatus(7L, false)).thenReturn(testUserResponse);

        mockMvc.perform(put("/api/users/7/status")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.enabled").value(false));
    }

    @Test
    @DisplayName("PUT /api/users/{id}/role: Admin updates user role")
    void updateUserRole_Success() throws Exception {
        UpdateRoleRequest request = new UpdateRoleRequest(Role.ADMIN);
        testUserResponse.setRole(Role.ADMIN);

        when(userService.updateUserRole(7L, Role.ADMIN)).thenReturn(testUserResponse);

        mockMvc.perform(put("/api/users/7/role")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("ADMIN"));
    }
}
