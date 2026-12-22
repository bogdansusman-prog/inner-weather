package ro.innerweather.therapist;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import ro.innerweather.checkin.CheckInResponse;
import ro.innerweather.insights.InsightsSummary;
import ro.innerweather.questionnaire.QuestionnaireResponseDto;
import ro.innerweather.questionnaire.QuestionnaireType;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;

// doar terapeutii; fiecare cerere verifica in service ca clientul chiar e al lor
@RestController
@RequestMapping("/api/therapist/clients")
@PreAuthorize("hasRole('THERAPIST')")
@RequiredArgsConstructor
public class TherapistClientController {

    private final TherapistClientService service;
    private final TherapistClientLinkService links;

    @GetMapping
    public List<ClientSummary> clients(@AuthenticationPrincipal Jwt jwt) {
        return service.clients(UUID.fromString(jwt.getSubject()));
    }

    // terapeutul renunta la un client
    @DeleteMapping("/{clientId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void remove(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clientId) {
        links.unlinkByTherapist(UUID.fromString(jwt.getSubject()), clientId);
    }

    @GetMapping("/{clientId}/check-ins")
    public List<CheckInResponse> checkIns(@AuthenticationPrincipal Jwt jwt,
                                          @PathVariable UUID clientId,
                                          @RequestParam(required = false) Instant from,
                                          @RequestParam(required = false) Instant to) {
        Instant end = to != null ? to : Instant.now();
        Instant start = from != null ? from : end.minus(30, ChronoUnit.DAYS);
        return service.checkIns(UUID.fromString(jwt.getSubject()), clientId, start, end);
    }

    @GetMapping("/{clientId}/questionnaires")
    public List<QuestionnaireResponseDto> questionnaires(@AuthenticationPrincipal Jwt jwt,
                                                         @PathVariable UUID clientId,
                                                         @RequestParam(required = false) QuestionnaireType type) {
        return service.questionnaires(UUID.fromString(jwt.getSubject()), clientId, type);
    }

    @GetMapping("/{clientId}/insights")
    public InsightsSummary insights(@AuthenticationPrincipal Jwt jwt,
                                    @PathVariable UUID clientId) {
        return service.insights(UUID.fromString(jwt.getSubject()), clientId);
    }
}
