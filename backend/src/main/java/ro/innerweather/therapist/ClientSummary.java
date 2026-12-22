package ro.innerweather.therapist;

import java.util.UUID;

// ce vede terapeutul despre un client in lista lui
public record ClientSummary(
        UUID id,
        String name,
        String email) {
}
