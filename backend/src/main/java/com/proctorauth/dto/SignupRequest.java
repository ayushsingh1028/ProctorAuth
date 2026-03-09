package com.proctorauth.dto;

import com.proctorauth.model.Role;
import lombok.Data;

@Data
public class SignupRequest {
    private String username;
    private String password;
    private Role role;
}
