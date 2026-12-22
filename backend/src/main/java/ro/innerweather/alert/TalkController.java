package ro.innerweather.alert;

import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

// butonul "I need to talk": raspunsul e mereu 200, ca aplicatia sa stie ce sa arate
@RestController
@RequestMapping("/api/talk")
@RequiredArgsConstructor
public class TalkController {

    private final AlertService alerts;

    @PostMapping
    public TalkResponse talk(@AuthenticationPrincipal Jwt jwt) {
        return new TalkResponse(alerts.requestTalk(UUID.fromString(jwt.getSubject())));
    }
}
