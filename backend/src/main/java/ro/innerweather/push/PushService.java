package ro.innerweather.push;

import com.google.auth.oauth2.GoogleCredentials;
import com.google.firebase.FirebaseApp;
import com.google.firebase.FirebaseOptions;
import com.google.firebase.messaging.BatchResponse;
import com.google.firebase.messaging.FirebaseMessaging;
import com.google.firebase.messaging.FirebaseMessagingException;
import com.google.firebase.messaging.Message;
import com.google.firebase.messaging.MessagingErrorCode;
import com.google.firebase.messaging.Notification;
import com.google.firebase.messaging.SendResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.io.FileInputStream;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;
import java.util.UUID;

// Trimite notificari push prin Firebase Cloud Messaging.
// Fara FIREBASE_CREDENTIALS aplicatia porneste normal si doar nu trimite nimic (teste, colegi fara cheie).
@Slf4j
@Service
public class PushService {

    private static final String APP_NAME = "inner-weather";

    private final PushTokenRepository tokens;
    private final FirebaseMessaging messaging; // null = push dezactivat

    public PushService(PushTokenRepository tokens,
                       @Value("${push.firebase.credentials:}") String credentialsPath) {
        this.tokens = tokens;
        this.messaging = initFirebase(credentialsPath);
    }

    public boolean isEnabled() {
        return messaging != null;
    }

    // trimite aceeasi notificare pe toate device-urile utilizatorului; nu arunca niciodata exceptii
    public void sendToUser(UUID userId, String title, String body, Map<String, String> data) {
        if (messaging == null) {
            log.debug("Push disabled, not sending '{}' to user {}", title, userId);
            return;
        }
        List<PushToken> userTokens = tokens.findByUserId(userId);
        if (userTokens.isEmpty()) {
            return;
        }

        List<Message> messages = userTokens.stream()
                .map(t -> Message.builder()
                        .setToken(t.getToken())
                        .setNotification(Notification.builder().setTitle(title).setBody(body).build())
                        .putAllData(data)
                        .build())
                .toList();

        try {
            BatchResponse batch = messaging.sendEach(messages);
            List<SendResponse> responses = batch.getResponses();
            for (int i = 0; i < responses.size(); i++) {
                SendResponse response = responses.get(i);
                if (!response.isSuccessful() && isDeadToken(response.getException())) {
                    // aplicatia a fost dezinstalata sau token-ul e invalid: nu mai incercam
                    tokens.delete(userTokens.get(i));
                    log.info("Removed invalid push token for user {}", userId);
                }
            }
            log.info("Push '{}' sent to user {}: {}/{} delivered",
                    title, userId, batch.getSuccessCount(), messages.size());
        } catch (FirebaseMessagingException | RuntimeException e) {
            // o notificare esuata nu trebuie sa strice cererea utilizatorului
            log.error("Push to user {} failed: {}", userId, e.getMessage());
        }
    }

    private static boolean isDeadToken(FirebaseMessagingException e) {
        if (e == null) {
            return false;
        }
        MessagingErrorCode code = e.getMessagingErrorCode();
        return code == MessagingErrorCode.UNREGISTERED || code == MessagingErrorCode.INVALID_ARGUMENT;
    }

    private static FirebaseMessaging initFirebase(String credentialsPath) {
        if (credentialsPath == null || credentialsPath.isBlank()) {
            log.info("Push notifications disabled: FIREBASE_CREDENTIALS is not set");
            return null;
        }
        Path path = Path.of(credentialsPath.trim());
        if (!Files.isReadable(path)) {
            log.error("Push notifications disabled: cannot read FIREBASE_CREDENTIALS file {}", path);
            return null;
        }
        try (InputStream in = new FileInputStream(path.toFile())) {
            FirebaseOptions options = FirebaseOptions.builder()
                    .setCredentials(GoogleCredentials.fromStream(in))
                    .build();
            // la repornirea cu devtools aplicatia Firebase exista deja in JVM
            FirebaseApp app = FirebaseApp.getApps().stream()
                    .filter(a -> a.getName().equals(APP_NAME))
                    .findFirst()
                    .orElseGet(() -> FirebaseApp.initializeApp(options, APP_NAME));
            log.info("Push notifications enabled (Firebase project {})", options.getProjectId());
            return FirebaseMessaging.getInstance(app);
        } catch (Exception e) {
            log.error("Push notifications disabled: invalid Firebase credentials ({})", e.getMessage());
            return null;
        }
    }
}
