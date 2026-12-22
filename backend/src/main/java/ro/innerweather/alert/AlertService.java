package ro.innerweather.alert;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import ro.innerweather.common.ApiException;
import ro.innerweather.push.PushService;
import ro.innerweather.therapist.TherapistClientLinkService;
import ro.innerweather.user.User;
import ro.innerweather.user.UserRepository;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class AlertService {

    // "I need to talk" apasat de mai multe ori in 10 minute creeaza o singura alerta
    static final Duration TALK_COOLDOWN = Duration.ofMinutes(10);

    private final AlertRepository alerts;
    private final TherapistClientLinkService links;
    private final UserRepository users;
    private final PushService push;

    // PHQ-9 intrebarea 9 > 0; intoarce true daca terapeutul a fost anuntat
    @Transactional
    public boolean raiseSelfHarm(UUID clientId) {
        Optional<UUID> therapistId = links.activeTherapistOf(clientId);
        if (therapistId.isEmpty()) {
            log.warn("SUPPORT_NEEDED: user={} answered PHQ-9 q9 > 0 and has no therapist", clientId);
            return false;
        }
        Alert alert = create(clientId, therapistId.get(), AlertType.SELF_HARM);
        log.warn("SUPPORT_NEEDED: user={} therapist={} alert={}", clientId, therapistId.get(), alert.getId());
        // textul nu spune cine si nici ce a raspuns: notificarea apare si pe ecranul blocat
        notifyAfterCommit(alert, "A client may need support", "Open Inner Weather to see the alert.");
        return true;
    }

    // butonul "I need to talk"; intoarce true daca clientul are terapeut (care a fost sau va fi anuntat)
    @Transactional
    public boolean requestTalk(UUID clientId) {
        Optional<UUID> therapistId = links.activeTherapistOf(clientId);
        if (therapistId.isEmpty()) {
            return false;
        }
        boolean recentlyAsked = alerts.existsByClientIdAndTherapistIdAndTypeAndSeenAtIsNullAndCreatedAtAfter(
                clientId, therapistId.get(), AlertType.TALK_REQUEST, Instant.now().minus(TALK_COOLDOWN));
        if (recentlyAsked) {
            return true;
        }
        Alert alert = create(clientId, therapistId.get(), AlertType.TALK_REQUEST);
        notifyAfterCommit(alert, "A client would like to talk", "Open Inner Weather to see who.");
        return true;
    }

    // alertele terapeutului, cele mai noi primele
    @Transactional(readOnly = true)
    public List<AlertResponse> list(UUID therapistId, boolean unseenOnly) {
        List<Alert> found = unseenOnly
                ? alerts.findByTherapistIdAndSeenAtIsNullOrderByCreatedAtDesc(therapistId)
                : alerts.findByTherapistIdOrderByCreatedAtDesc(therapistId);

        Map<UUID, String> names = users.findAllById(found.stream().map(Alert::getClientId).distinct().toList())
                .stream()
                .collect(Collectors.toMap(User::getId, User::getDisplayName, (a, b) -> a));

        return found.stream()
                .map(a -> AlertResponse.from(a, names.get(a.getClientId())))
                .toList();
    }

    // 404 si pentru alerta altui terapeut, ca sa nu dezvaluim ca exista
    @Transactional
    public void markSeen(UUID therapistId, UUID alertId, boolean seen) {
        Alert alert = alerts.findByIdAndTherapistId(alertId, therapistId)
                .orElseThrow(() -> ApiException.notFound("Alert not found"));
        if (seen && alert.getSeenAt() == null) {
            alert.setSeenAt(Instant.now());
        } else if (!seen) {
            alert.setSeenAt(null);
        }
    }

    private Alert create(UUID clientId, UUID therapistId, AlertType type) {
        Alert alert = new Alert();
        alert.setClientId(clientId);
        alert.setTherapistId(therapistId);
        alert.setType(type);
        return alerts.save(alert);
    }

    // push-ul pleaca doar dupa ce alerta e salvata, ca terapeutul sa o gaseasca deschizand aplicatia
    private void notifyAfterCommit(Alert alert, String title, String body) {
        Map<String, String> data = Map.of(
                "type", alert.getType().name(),
                "alertId", alert.getId().toString());
        Runnable send = () -> push.sendToUser(alert.getTherapistId(), title, body, data);

        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    send.run();
                }
            });
        } else {
            send.run();
        }
    }
}
