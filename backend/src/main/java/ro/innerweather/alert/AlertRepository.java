package ro.innerweather.alert;

import org.springframework.data.jpa.repository.JpaRepository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface AlertRepository extends JpaRepository<Alert, UUID> {

    List<Alert> findByTherapistIdOrderByCreatedAtDesc(UUID therapistId);

    List<Alert> findByTherapistIdAndSeenAtIsNullOrderByCreatedAtDesc(UUID therapistId);

    Optional<Alert> findByIdAndTherapistId(UUID id, UUID therapistId);

    // anti-spam pentru "I need to talk"
    boolean existsByClientIdAndTherapistIdAndTypeAndSeenAtIsNullAndCreatedAtAfter(
            UUID clientId, UUID therapistId, AlertType type, Instant after);
}
