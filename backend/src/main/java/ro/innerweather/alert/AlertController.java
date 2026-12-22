package ro.innerweather.alert;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/therapist/alerts")
@PreAuthorize("hasRole('THERAPIST')")
@RequiredArgsConstructor
public class AlertController {

    private final AlertService service;

    // ?unseen=true doar cele nevazute (pentru badge)
    @GetMapping
    public List<AlertResponse> list(@AuthenticationPrincipal Jwt jwt,
                                    @RequestParam(defaultValue = "false") boolean unseen) {
        return service.list(UUID.fromString(jwt.getSubject()), unseen);
    }

    @PatchMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void markSeen(@AuthenticationPrincipal Jwt jwt,
                         @PathVariable UUID id,
                         @Valid @RequestBody AlertSeenRequest request) {
        service.markSeen(UUID.fromString(jwt.getSubject()), id, request.seen());
    }
}
