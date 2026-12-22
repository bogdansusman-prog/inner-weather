package ro.innerweather.user;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface UserRepository extends JpaRepository<User, UUID> {

    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    // clientii inregistrati cu codul unui terapeut
    List<User> findByTherapistId(UUID therapistId);
}