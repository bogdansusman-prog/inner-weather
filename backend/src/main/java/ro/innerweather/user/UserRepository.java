package ro.innerweather.user;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface UserRepository extends JpaRepository<User, UUID> {

    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    // cine primeste reamintirea: are reamintirea pornita, are cel putin un device inregistrat
    // si nu a facut niciun check-in de la `since` (inceputul zilei, ora Romaniei)
    @Query("""
            SELECT u.id FROM User u
            WHERE u.dailyReminder = true
              AND EXISTS (SELECT t FROM PushToken t WHERE t.userId = u.id)
              AND NOT EXISTS (SELECT c FROM CheckIn c WHERE c.user.id = u.id AND c.checkedInAt >= :since)
            """)
    List<UUID> findIdsToRemind(@Param("since") Instant since);
}
