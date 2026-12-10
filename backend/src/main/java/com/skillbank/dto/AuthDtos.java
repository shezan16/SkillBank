package com.skillbank.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public final class AuthDtos {

    private AuthDtos() {
    }

    public record RegisterRequest(
            @NotBlank @Size(min = 2, max = 120) String fullName,
            @NotBlank @Email @Size(max = 160) String email,
            @NotBlank @Size(min = 3, max = 40) String studentId,
            @NotBlank @Size(max = 160) String university,
            @NotBlank @Size(max = 120) String department,
            @NotNull @Min(1) @Max(12) Integer semester,
            @NotBlank
            @Size(min = 8, max = 72, message = "Password must have 8 to 72 characters")
            @Pattern(regexp = ".*[A-Za-z].*", message = "Password must contain a letter")
            String password,
            @NotBlank String confirmPassword
    ) {
    }

    public record LoginRequest(
            @NotBlank @Email String email,
            @NotBlank String password
    ) {
    }

    public record ForgotPasswordRequest(@NotBlank @Email String email) {
    }

    public record ResetPasswordRequest(
            @NotBlank String token,
            @NotBlank @Size(min = 8, max = 72) String password,
            @NotBlank String confirmPassword
    ) {
    }

    public record AuthResponse(
            String token,
            UserDtos.ProfileDto user,
            String resetToken
    ) {
    }
}
