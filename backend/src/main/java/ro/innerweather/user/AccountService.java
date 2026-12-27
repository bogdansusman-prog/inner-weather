package ro.innerweather.user;

import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ro.innerweather.checkin.CheckInService;
import ro.innerweather.common.ApiException;
import ro.innerweather.journal.JournalService;
import ro.innerweather.questionnaire.QuestionnaireService;
import ro.innerweather.therapist.TherapistClientLinkResponse;
import ro.innerweather.therapist.TherapistClientLinkService;
import ro.innerweather.therapist.TherapistProfile;
import ro.innerweather.therapist.TherapistProfileRepository;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AccountService {

    private final UserRepository users;
    private final TherapistProfileRepository therapists;
    private final PasswordEncoder passwordEncoder;
    private final CheckInService checkIns;
    private final QuestionnaireService questionnaires;
    private final JournalService journal;
    private final TherapistClientLinkService links;

    @Transactional(readOnly = true)
    public MeResponse me(UUID userId) {
        User user = findUser(userId);
        TherapistProfile profile = user.getRole() == Role.THERAPIST
                ? therapists.findById(userId).orElse(null)
                : null;
        return new MeResponse(
                user.getId(),
                user.getEmail(),
                user.getDisplayName(),
                user.getRole(),
                profile == null ? null : profile.getStatus(),
                profile == null ? null : profile.getInviteCode(),
                user.getAvatar(),
                user.isDailyReminder());
    }

    // PATCH /api/me: schimba doar campurile trimise
    @Transactional
    public MeResponse update(UUID userId, UpdateProfileRequest request) {
        User user = findUser(userId);
        if (request.displayName() != null) {
            String name = request.displayName().trim();
            if (name.isEmpty()) {
                throw ApiException.invalidField("displayName", "Name must not be empty");
            }
            user.setDisplayName(name);
        }
        if (request.avatar() != null) {
            // textul gol sterge avatarul: in aplicatie apare din nou initiala
            user.setAvatar(request.avatar().isEmpty() ? null : request.avatar());
        }
        if (request.dailyReminder() != null) {
            user.setDailyReminder(request.dailyReminder());
        }
        return me(userId);
    }

    // GDPR - dreptul de acces: tot ce stim despre utilizator, intr-un singur document
    @Transactional(readOnly = true)
    public DataExport export(UUID userId) {
        List<TherapistClientLinkResponse> allLinks = new ArrayList<>(links.getLinksForClient(userId));
        allLinks.addAll(links.getLinksForTherapist(userId));

        return new DataExport(
                Instant.now(),
                me(userId),
                checkIns.list(userId, Instant.EPOCH, Instant.now()),
                questionnaires.getHistory(userId, null),
                journal.getAll(userId),
                allLinks);
    }

    // GDPR - dreptul la stergere. Baza de date sterge in cascada check-in-urile, chestionarele,
    // jurnalul, legaturile, profilul de terapeut, refresh si push token-urile.
    // Clientii unui terapeut sters raman, dar fara terapeut (therapist_id devine NULL).
    @Transactional
    public void delete(UUID userId, String password) {
        User user = findUser(userId);
        if (!passwordEncoder.matches(password, user.getPasswordHash())) {
            throw ApiException.unauthorized("INVALID_CREDENTIALS", "Invalid password");
        }
        users.delete(user);
    }

    private User findUser(UUID userId) {
        return users.findById(userId)
                .orElseThrow(() -> ApiException.unauthorized("USER_NOT_FOUND", "Account no longer exists"));
    }
}
