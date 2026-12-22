package ro.innerweather.user;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/api/me")
@RequiredArgsConstructor
public class MeController {

    private final AccountService accounts;

    @GetMapping
    public MeResponse me(@AuthenticationPrincipal Jwt jwt) {
        return accounts.me(UUID.fromString(jwt.getSubject()));
    }

    // nume, avatar, reamintirea zilnica (toate optionale)
    @PatchMapping
    public MeResponse update(@AuthenticationPrincipal Jwt jwt,
                             @Valid @RequestBody UpdateProfileRequest request) {
        return accounts.update(UUID.fromString(jwt.getSubject()), request);
    }

    // GDPR: descarcarea tuturor datelor
    @GetMapping("/export")
    public ResponseEntity<DataExport> export(@AuthenticationPrincipal Jwt jwt) {
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"inner-weather-data.json\"")
                .body(accounts.export(UUID.fromString(jwt.getSubject())));
    }

    // GDPR: stergerea contului, cu parola ca confirmare
    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal Jwt jwt,
                       @Valid @RequestBody DeleteAccountRequest request) {
        accounts.delete(UUID.fromString(jwt.getSubject()), request.password());
    }
}
