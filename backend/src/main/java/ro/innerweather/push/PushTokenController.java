package ro.innerweather.push;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

// aplicatia mobila isi inregistreaza aici device-ul pentru notificari push (Firebase)
@RestController
@RequestMapping("/api/push/token")
@RequiredArgsConstructor
public class PushTokenController {

    private final PushTokenService service;

    @PostMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void register(@AuthenticationPrincipal Jwt jwt,
                         @Valid @RequestBody PushTokenRequest request) {
        service.register(UUID.fromString(jwt.getSubject()), request);
    }

    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void unregister(@AuthenticationPrincipal Jwt jwt,
                           @RequestParam String token) {
        service.unregister(UUID.fromString(jwt.getSubject()), token);
    }
}
