package ro.innerweather.therapist;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface TherapistClientLinkRepository extends JpaRepository<TherapistClientLink, UUID> {

    List<TherapistClientLink> findByTherapistId(UUID therapistId);

    List<TherapistClientLink> findByTherapistIdAndStatus(UUID therapistId, LinkStatus status);

    List<TherapistClientLink> findByClientId(UUID clientId);

    Optional<TherapistClientLink> findByTherapistIdAndClientId(UUID therapistId, UUID clientId);

    // terapeutul activ al unui client: baza de date garanteaza cel mult o legatura ACCEPTED pe client
    Optional<TherapistClientLink> findByClientIdAndStatus(UUID clientId, LinkStatus status);

    boolean existsByTherapistIdAndClientIdAndStatus(UUID therapistId, UUID clientId, LinkStatus status);
}
