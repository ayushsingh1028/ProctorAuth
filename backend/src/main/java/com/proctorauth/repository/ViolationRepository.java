package com.proctorauth.repository;

import com.proctorauth.model.Violation;
import com.proctorauth.model.Attempt;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ViolationRepository extends JpaRepository<Violation, Long> {
    List<Violation> findByAttempt(Attempt attempt);
}
