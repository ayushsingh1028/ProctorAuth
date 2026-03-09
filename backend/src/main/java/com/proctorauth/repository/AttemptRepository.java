package com.proctorauth.repository;

import com.proctorauth.model.Attempt;
import com.proctorauth.model.User;
import com.proctorauth.model.Quiz;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface AttemptRepository extends JpaRepository<Attempt, Long> {
    List<Attempt> findByStudent(User student);

    List<Attempt> findByQuizId(Long quizId);

    List<Attempt> findByStudentAndQuiz(User student, Quiz quiz);
}
