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
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class UserServiceImpl implements UserService {

    private static final Logger log = LoggerFactory.getLogger(UserServiceImpl.class);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;

    public UserServiceImpl(UserRepository userRepository,
                           PasswordEncoder passwordEncoder,
                           JwtTokenProvider jwtTokenProvider) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtTokenProvider = jwtTokenProvider;
    }

    @Override
    @Transactional
    public UserResponse register(RegisterRequest request) {
        String normalizedEmail = User.normalizeEmail(request.getEmail());

        if (userRepository.existsByEmail(normalizedEmail)) {
            log.warn("Registration rejected: email already exists");
            throw new EmailAlreadyExistsException(normalizedEmail);
        }

        String passwordHash = passwordEncoder.encode(request.getPassword());
        User user = new User(request.getFullName().trim(), normalizedEmail, passwordHash, Role.CUSTOMER);

        User savedUser = userRepository.save(user);
        log.info("New customer account registered with ID: {}", savedUser.getId());

        return mapToUserResponse(savedUser);
    }

    @Override
    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        String normalizedEmail = User.normalizeEmail(request.getEmail());

        User user = userRepository.findByEmail(normalizedEmail)
                .orElseThrow(() -> {
                    log.warn("Login failed: email not found");
                    return new InvalidCredentialsException();
                });

        if (!passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            log.warn("Login failed: password mismatch for user ID: {}", user.getId());
            throw new InvalidCredentialsException();
        }

        if (!user.isEnabled()) {
            log.warn("Login rejected: account is disabled for user ID: {}", user.getId());
            throw new AccountDisabledException("Your account is disabled. Please contact FreshCart support.");
        }

        UserPrincipal principal = UserPrincipal.create(user);
        String token = jwtTokenProvider.generateToken(principal);
        long expiresInSeconds = jwtTokenProvider.getExpirationInMs() / 1000;

        log.info("User ID: {} successfully authenticated", user.getId());
        return new AuthResponse(token, expiresInSeconds, mapToUserResponse(user));
    }

    @Override
    @Transactional(readOnly = true)
    public UserResponse getProfile(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new UserNotFoundException(userId));
        return mapToUserResponse(user);
    }

    @Override
    @Transactional
    public UserResponse updateProfile(Long userId, UpdateProfileRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new UserNotFoundException(userId));

        user.setFullName(request.getFullName().trim());
        User updated = userRepository.save(user);
        log.info("User ID: {} profile updated", userId);

        return mapToUserResponse(updated);
    }

    @Override
    @Transactional(readOnly = true)
    public UserResponse getUserById(Long targetUserId, UserPrincipal currentPrincipal) {
        if (!currentPrincipal.isAdmin() && !currentPrincipal.getId().equals(targetUserId)) {
            log.warn("Unauthorized profile access attempt: User ID {} tried to view User ID {}",
                    currentPrincipal.getId(), targetUserId);
            throw new UnauthorizedAccessException("You do not have permission to view this user profile");
        }

        User user = userRepository.findById(targetUserId)
                .orElseThrow(() -> new UserNotFoundException(targetUserId));
        return mapToUserResponse(user);
    }

    @Override
    @Transactional(readOnly = true)
    public PagedResponse<UserResponse> getAllUsers(Pageable pageable) {
        Page<User> page = userRepository.findAll(pageable);
        List<UserResponse> content = page.getContent().stream()
                .map(this::mapToUserResponse)
                .toList();

        return new PagedResponse<>(
                content,
                page.getNumber(),
                page.getSize(),
                page.getTotalElements(),
                page.getTotalPages(),
                page.isLast()
        );
    }

    @Override
    @Transactional
    public UserResponse updateUserStatus(Long targetUserId, boolean enabled) {
        User user = userRepository.findById(targetUserId)
                .orElseThrow(() -> new UserNotFoundException(targetUserId));

        user.setEnabled(enabled);
        User updated = userRepository.save(user);
        log.info("User ID: {} status changed to enabled={}", targetUserId, enabled);

        return mapToUserResponse(updated);
    }

    @Override
    @Transactional
    public UserResponse updateUserRole(Long targetUserId, Role newRole) {
        User user = userRepository.findById(targetUserId)
                .orElseThrow(() -> new UserNotFoundException(targetUserId));

        user.setRole(newRole);
        User updated = userRepository.save(user);
        log.info("User ID: {} role updated to {}", targetUserId, newRole);

        return mapToUserResponse(updated);
    }

    private UserResponse mapToUserResponse(User user) {
        return new UserResponse(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getRole(),
                user.isEnabled(),
                user.getCreatedAt(),
                user.getUpdatedAt()
        );
    }
}
