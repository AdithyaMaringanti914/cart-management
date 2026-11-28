package com.freshcart.user.service;

import com.freshcart.user.dto.request.LoginRequest;
import com.freshcart.user.dto.request.RegisterRequest;
import com.freshcart.user.dto.request.UpdateProfileRequest;
import com.freshcart.user.dto.response.AuthResponse;
import com.freshcart.user.dto.response.PagedResponse;
import com.freshcart.user.dto.response.UserResponse;
import com.freshcart.user.entity.Role;
import com.freshcart.user.security.UserPrincipal;
import org.springframework.data.domain.Pageable;

public interface UserService {

    UserResponse register(RegisterRequest request);

    AuthResponse login(LoginRequest request);

    UserResponse getProfile(Long userId);

    UserResponse updateProfile(Long userId, UpdateProfileRequest request);

    UserResponse getUserById(Long targetUserId, UserPrincipal currentPrincipal);

    PagedResponse<UserResponse> getAllUsers(Pageable pageable);

    UserResponse updateUserStatus(Long targetUserId, boolean enabled);

    UserResponse updateUserRole(Long targetUserId, Role newRole);
}
