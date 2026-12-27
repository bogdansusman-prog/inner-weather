package ro.innerweather.therapist;

import java.time.Instant;
import java.util.UUID;

public record TherapistClientLinkResponse(
        UUID id,
        UUID therapistId,
        UUID clientId,
        LinkStatus status,
        Instant createdAt,
        Instant updatedAt,
        String clientName,   // doar in lista terapeutului (cine i-a trimis cererea); altfel null
        String clientEmail) {

    public static TherapistClientLinkResponse from(TherapistClientLink link) {
        return from(link, null, null);
    }

    public static TherapistClientLinkResponse from(TherapistClientLink link, String clientName, String clientEmail) {
        return new TherapistClientLinkResponse(
                link.getId(),
                link.getTherapistId(),
                link.getClientId(),
                link.getStatus(),
                link.getCreatedAt(),
                link.getUpdatedAt(),
                clientName,
                clientEmail);
    }
}