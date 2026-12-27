package ro.innerweather.therapist;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ro.innerweather.common.ApiException;
import ro.innerweather.user.User;
import ro.innerweather.user.UserRepository;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

// legaturile client - terapeut. Regula: un client are cel mult un terapeut activ (legatura ACCEPTED).
@Service
@RequiredArgsConstructor
public class TherapistClientLinkService {

    private final TherapistClientLinkRepository links;
    private final TherapistProfileRepository therapists;
    private final UserRepository users;

    // terapeutul activ al clientului (singura sursa de adevar pentru "cine e terapeutul meu")
    @Transactional(readOnly = true)
    public Optional<UUID> activeTherapistOf(UUID clientId) {
        return links.findByClientIdAndStatus(clientId, LinkStatus.ACCEPTED)
                .map(TherapistClientLink::getTherapistId);
    }

    @Transactional(readOnly = true)
    public boolean isActiveClient(UUID therapistId, UUID clientId) {
        return links.existsByTherapistIdAndClientIdAndStatus(therapistId, clientId, LinkStatus.ACCEPTED);
    }

    // clientul trimite cerere catre un terapeut (prin codul de invitatie)
    @Transactional
    public TherapistClientLinkResponse requestLink(UUID clientId, String inviteCode) {
        TherapistProfile therapist = therapists
                .findByInviteCodeAndStatus(inviteCode.trim().toUpperCase(), TherapistStatus.APPROVED)
                .orElseThrow(() -> ApiException.notFound("Unknown therapist code"));

        UUID therapistId = therapist.getUserId();
        Optional<TherapistClientLink> existing = links.findByTherapistIdAndClientId(therapistId, clientId);

        if (existing.isPresent()) {
            TherapistClientLink link = existing.get();
            if (link.getStatus() == LinkStatus.PENDING || link.getStatus() == LinkStatus.ACCEPTED) {
                throw ApiException.conflict("LINK_EXISTS", "A request already exists for this therapist");
            }
            // dupa REJECTED sau ENDED, clientul poate cere din nou
            link.setStatus(LinkStatus.PENDING);
            link.setUpdatedAt(Instant.now());
            return TherapistClientLinkResponse.from(links.save(link));
        }

        TherapistClientLink link = new TherapistClientLink();
        link.setTherapistId(therapistId);
        link.setClientId(clientId);
        return TherapistClientLinkResponse.from(links.save(link));
    }

    // legaturile terapeutului, fara datele clientilor (folosite si la exportul GDPR al terapeutului)
    @Transactional(readOnly = true)
    public List<TherapistClientLinkResponse> getLinksForTherapist(UUID therapistId) {
        return links.findByTherapistId(therapistId)
                .stream()
                .map(TherapistClientLinkResponse::from)
                .toList();
    }

    // terapeutul vede cererile primite. Numele si emailul apar doar cat cererea e in asteptare:
    // dupa refuz sau dezlegare, terapeutul nu mai are voie sa vada datele clientului
    @Transactional(readOnly = true)
    public List<TherapistClientLinkResponse> getRequestsForTherapist(UUID therapistId) {
        List<TherapistClientLink> found = links.findByTherapistId(therapistId);
        List<UUID> pendingClientIds = found.stream()
                .filter(link -> link.getStatus() == LinkStatus.PENDING)
                .map(TherapistClientLink::getClientId)
                .toList();
        Map<UUID, User> pendingClients = users.findAllById(pendingClientIds)
                .stream()
                .collect(Collectors.toMap(User::getId, Function.identity()));
        return found.stream()
                .map(link -> {
                    User client = pendingClients.get(link.getClientId());
                    return client == null
                            ? TherapistClientLinkResponse.from(link)
                            : TherapistClientLinkResponse.from(link, client.getDisplayName(), client.getEmail());
                })
                .toList();
    }

    // terapeutul accepta sau respinge o cerere
    @Transactional
    public TherapistClientLinkResponse updateStatus(UUID therapistId, UUID linkId, LinkStatus newStatus) {
        if (newStatus != LinkStatus.ACCEPTED && newStatus != LinkStatus.REJECTED) {
            throw ApiException.invalidField("status", "Status must be ACCEPTED or REJECTED");
        }

        TherapistClientLink link = links.findById(linkId)
                .filter(l -> l.getTherapistId().equals(therapistId))
                .orElseThrow(() -> ApiException.notFound("Link not found"));

        if (link.getStatus() != LinkStatus.PENDING) {
            throw ApiException.conflict("LINK_NOT_PENDING", "Link is already " + link.getStatus());
        }

        if (newStatus == LinkStatus.ACCEPTED) {
            // legatura veche a clientului se inchide inainte (indexul unic permite o singura ACCEPTED)
            links.findByClientIdAndStatus(link.getClientId(), LinkStatus.ACCEPTED)
                    .ifPresent(this::end);
        }

        link.setStatus(newStatus);
        link.setUpdatedAt(Instant.now());
        return TherapistClientLinkResponse.from(links.save(link));
    }

    // clientul vede cererile lui
    @Transactional(readOnly = true)
    public List<TherapistClientLinkResponse> getLinksForClient(UUID clientId) {
        return links.findByClientId(clientId)
                .stream()
                .map(TherapistClientLinkResponse::from)
                .toList();
    }

    // clientul se dezleaga de terapeutul activ; fara terapeut nu se intampla nimic
    @Transactional
    public void unlinkByClient(UUID clientId) {
        links.findByClientIdAndStatus(clientId, LinkStatus.ACCEPTED).ifPresent(this::end);
    }

    // terapeutul renunta la un client; 404 daca nu e clientul lui
    @Transactional
    public void unlinkByTherapist(UUID therapistId, UUID clientId) {
        TherapistClientLink link = links.findByTherapistIdAndClientId(therapistId, clientId)
                .filter(l -> l.getStatus() == LinkStatus.ACCEPTED)
                .orElseThrow(() -> ApiException.notFound("Client not found"));
        end(link);
    }

    // flush imediat, ca indexul unic sa vada schimbarea inainte de o eventuala noua acceptare
    private void end(TherapistClientLink link) {
        link.setStatus(LinkStatus.ENDED);
        link.setUpdatedAt(Instant.now());
        links.saveAndFlush(link);
    }
}
