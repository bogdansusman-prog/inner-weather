package ro.innerweather.therapist;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface TherapistClientLinkRepository extends JpaRepository<TherapistClientLink, UUID> {

    List<TherapistClientLink> findByTherapistId(UUID therapistId);

    List<TherapistClientLink> findByClientId(UUID clientId);

    Optional<TherapistClientLink> findByTherapistIdAndClientId(UUID therapistId, UUID clientId);

    boolean existsByTherapistIdAndClientId(UUID therapistId, UUID clientId);

    // un client poate avea mai multi terapeuti acceptati; il luam pe cel mai recent
    Optional<TherapistClientLink> findFirstByClientIdAndStatusOrderByUpdatedAtDesc(UUID clientId, LinkStatus status);
}