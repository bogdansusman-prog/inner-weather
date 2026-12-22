package ro.innerweather.alert;

import java.time.Instant;
import java.util.UUID;

public record AlertResponse(
        UUID id,
        UUID clientId,
        String clientName,
        AlertType type,
        Instant createdAt,
        Instant seenAt) {

    static AlertResponse from(Alert alert, String clientName) {
        return new AlertResponse(alert.getId(), alert.getClientId(), clientName,
                alert.getType(), alert.getCreatedAt(), alert.getSeenAt());
    }
}
