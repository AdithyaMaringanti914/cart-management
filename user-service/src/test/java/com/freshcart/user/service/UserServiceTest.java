package com.freshcart.user.service;

import com.freshcart.user.dto.request.LoginRequest;
import com.freshcart.user.dto.request.RegisterRequest;
import com.freshcart.user.dto.request.UpdateProfileRequest;
import com.freshcart.user.dto.response.AuthResponse;
import com.freshcart.user.dto.response.PagedResponse;
import com.freshcart.user.dto.response.UserResponse;
import com.freshcart.user.entity.Role;
import com.freshcart.user.entity.User;
import com.freshcart.user.exception.AccountDisabledException;
import com.freshcart.user.exception.EmailAlreadyExistsException;
import com.freshcart.user.exception.InvalidCredentialsException;
import com.freshcart.user.exception.UnauthorizedAccessException;
import com.freshcart.user.exception.UserNotFoundException;
import com.freshcart.user.repository.UserRepository;
import com.freshcart.user.security.JwtTokenProvider;
import com.freshcart.user.security.UserPrincipal;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.Collections;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class UserServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private JwtTokenProvider jwtTokenProvider;

    @InjectMocks
    private UserServiceImpl userService;

    private User sampleUser;
    private User adminUser;

    @BeforeEach
    void setUp() {
        sampleUser = new User("Alice Green", "alice@example.com", "hashed_pwd", Role.CUSTOMER);
        sampleUser.setId(10L);
        sampleUser.setCreatedAt(OffsetDateTime.now(ZoneOffset.UTC));
        sampleUser.setUpdatedAt(OffsetDateTime.now(ZoneOffset.UTC));

        adminUser = new User("Admin Bob", "admin@freshcart.com", "hashed_pwd", Role.ADMIN);
        adminUser.setId(1L);
        adminUser.setCreatedAt(OffsetDateTime.now(ZoneOffset.UTC));
        adminUser.setUpdatedAt(OffsetDateTime.now(ZoneOffset.UTC));
    }

    @Test
    @DisplayName("register: Success creates customer account with hashed password and normalized email")
    void register_Success() {
        RegisterRequest request = new RegisterRequest("Alice Green", "ALICE@EXAMPLE.COM ", "secret123");

        when(userRepository.existsByEmail("alice@example.com")).thenReturn(false);
        when(passwordEncoder.encode("secret123")).thenReturn("hashed_pwd");
        when(userRepository.save(any(User.class))).thenReturn(sampleUser);

        UserResponse response = userService.register(request);

        assertNotNull(response);
        assertEquals(10L, response.getId());
        assertEquals("Alice Green", response.getFullName());
        assertEquals("alice@example.com", response.getEmail());
        assertEquals(Role.CUSTOMER, response.getRole());
        assertTrue(response.isEnabled());

        verify(userRepository).save(argThat(u ->
                u.getEmail().equals("alice@example.com") &&
                u.getPasswordHash().equals("hashed_pwd") &&
                u.getRole() == Role.CUSTOMER
        ));
    }

    @Test
    @DisplayName("register: Throws EmailAlreadyExistsException when email is taken")
    void register_DuplicateEmail_ThrowsException() {
        RegisterRequest request = new RegisterRequest("Alice Green", "alice@example.com", "secret123");
        when(userRepository.existsByEmail("alice@example.com")).thenReturn(true);

        assertThrows(EmailAlreadyExistsException.class, () -> userService.register(request));
        verify(userRepository, never()).save(any());
    }

    @Test
    @DisplayName("login: Success returns JWT token and user profile")
    void login_Success() {
        LoginRequest request = new LoginRequest("alice@example.com", "secret123");

        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(sampleUser));
        when(passwordEncoder.matches("secret123", "hashed_pwd")).thenReturn(true);
        when(jwtTokenProvider.generateToken(any(UserPrincipal.class))).thenReturn("mock.jwt.token");
        when(jwtTokenProvider.getExpirationInMs()).thenReturn(86400000L);

        AuthResponse response = userService.login(request);

        assertNotNull(response);
        assertEquals("mock.jwt.token", response.getAccessToken());
        assertEquals("Bearer", response.getTokenType());
        assertEquals(86400L, response.getExpiresIn());
        assertEquals("alice@example.com", response.getUser().getEmail());
    }

    @Test
    @DisplayName("login: Throws InvalidCredentialsException when email not found")
    void login_EmailNotFound_ThrowsException() {
        LoginRequest request = new LoginRequest("unknown@example.com", "secret123");
        when(userRepository.findByEmail("unknown@example.com")).thenReturn(Optional.empty());

        assertThrows(InvalidCredentialsException.class, () -> userService.login(request));
    }

    @Test
    @DisplayName("login: Throws InvalidCredentialsException when password does not match")
    void login_WrongPassword_ThrowsException() {
        LoginRequest request = new LoginRequest("alice@example.com", "wrongpwd");
        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(sampleUser));
        when(passwordEncoder.matches("wrongpwd", "hashed_pwd")).thenReturn(false);

        assertThrows(InvalidCredentialsException.class, () -> userService.login(request));
    }

    @Test
    @DisplayName("login: Throws AccountDisabledException when account is disabled")
    void login_DisabledAccount_ThrowsException() {
        sampleUser.setEnabled(false);
        LoginRequest request = new LoginRequest("alice@example.com", "secret123");

        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(sampleUser));
        when(passwordEncoder.matches("secret123", "hashed_pwd")).thenReturn(true);

        assertThrows(AccountDisabledException.class, () -> userService.login(request));
    }

    @Test
    @DisplayName("getProfile: Success returns user details")
    void getProfile_Success() {
        when(userRepository.findById(10L)).thenReturn(Optional.of(sampleUser));

        UserResponse response = userService.getProfile(10L);

        assertNotNull(response);
        assertEquals(10L, response.getId());
        assertEquals("Alice Green", response.getFullName());
    }

    @Test
    @DisplayName("getProfile: Throws UserNotFoundException when user id not found")
    void getProfile_NotFound() {
        when(userRepository.findById(999L)).thenReturn(Optional.empty());

        assertThrows(UserNotFoundException.class, () -> userService.getProfile(999L));
    }

    @Test
    @DisplayName("updateProfile: Success updates full name")
    void updateProfile_Success() {
        UpdateProfileRequest request = new UpdateProfileRequest("Alice Walker");
        when(userRepository.findById(10L)).thenReturn(Optional.of(sampleUser));
        when(userRepository.save(any(User.class))).thenAnswer(i -> i.getArgument(0));

        UserResponse response = userService.updateProfile(10L, request);

        assertNotNull(response);
        assertEquals("Alice Walker", response.getFullName());
        verify(userRepository).save(sampleUser);
    }

    @Test
    @DisplayName("getUserById: Allowed when user accesses their own profile")
    void getUserById_SelfAccess_Success() {
        UserPrincipal principal = UserPrincipal.create(sampleUser);
        when(userRepository.findById(10L)).thenReturn(Optional.of(sampleUser));

        UserResponse response = userService.getUserById(10L, principal);

        assertNotNull(response);
        assertEquals(10L, response.getId());
    }

    @Test
    @DisplayName("getUserById: Allowed when admin accesses another user profile")
    void getUserById_AdminAccess_Success() {
        UserPrincipal adminPrincipal = UserPrincipal.create(adminUser);
        when(userRepository.findById(10L)).thenReturn(Optional.of(sampleUser));

        UserResponse response = userService.getUserById(10L, adminPrincipal);

        assertNotNull(response);
        assertEquals(10L, response.getId());
    }

    @Test
    @DisplayName("getUserById: Throws UnauthorizedAccessException when customer accesses another profile")
    void getUserById_UnauthorizedAccess_ThrowsException() {
        User otherUser = new User("Other", "other@example.com", "pwd", Role.CUSTOMER);
        otherUser.setId(99L);
        UserPrincipal customerPrincipal = UserPrincipal.create(sampleUser); // ID 10

        assertThrows(UnauthorizedAccessException.class, () -> userService.getUserById(99L, customerPrincipal));
        verify(userRepository, never()).findById(any());
    }

    @Test
    @DisplayName("getAllUsers: Success returns paginated users")
    void getAllUsers_Success() {
        PageRequest pageRequest = PageRequest.of(0, 10);
        Page<User> page = new PageImpl<>(List.of(sampleUser), pageRequest, 1);
        when(userRepository.findAll(pageRequest)).thenReturn(page);

        PagedResponse<UserResponse> response = userService.getAllUsers(pageRequest);

        assertNotNull(response);
        assertEquals(1, response.getContent().size());
        assertEquals(1, response.getTotalElements());
    }

    @Test
    @DisplayName("updateUserStatus: Success enables or disables user")
    void updateUserStatus_Success() {
        when(userRepository.findById(10L)).thenReturn(Optional.of(sampleUser));
        when(userRepository.save(any(User.class))).thenAnswer(i -> i.getArgument(0));

        UserResponse response = userService.updateUserStatus(10L, false);

        assertNotNull(response);
        assertFalse(response.isEnabled());
        assertFalse(sampleUser.isEnabled());
    }

    @Test
    @DisplayName("updateUserRole: Success updates role to ADMIN")
    void updateUserRole_Success() {
        when(userRepository.findById(10L)).thenReturn(Optional.of(sampleUser));
        when(userRepository.save(any(User.class))).thenAnswer(i -> i.getArgument(0));

        UserResponse response = userService.updateUserRole(10L, Role.ADMIN);

        assertNotNull(response);
        assertEquals(Role.ADMIN, response.getRole());
        assertEquals(Role.ADMIN, sampleUser.getRole());
    }
}
