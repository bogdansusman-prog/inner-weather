package ro.innerweather.push;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@RequiredArgsConstructor
public class PushTokenService {

    private final PushTokenRepository tokens;

    // acelasi token trimis de doua ori nu se dubleaza
    @Transactional
    public void register(UUID userId, PushTokenRequest request) {
        String token = request.token().trim();
        if (tokens.existsByUserIdAndToken(userId, token)) {
            return;
        }
        PushToken pushToken = new PushToken();
        pushToken.setUserId(userId);
        pushToken.setToken(token);
        pushToken.setDeviceType(request.deviceType() == null ? "UNKNOWN" : request.deviceType());
        tokens.save(pushToken);
    }

    // la logout de pe un device, aplicatia isi sterge token-ul
    @Transactional
    public void unregister(UUID userId, String token) {
        tokens.deleteByUserIdAndToken(userId, token.trim());
    }
}
