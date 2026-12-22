package ro.innerweather.demo;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import ro.innerweather.alert.Alert;
import ro.innerweather.alert.AlertRepository;
import ro.innerweather.alert.AlertType;
import ro.innerweather.checkin.CheckIn;
import ro.innerweather.checkin.CheckInRepository;
import ro.innerweather.journal.EncryptionService;
import ro.innerweather.journal.JournalEntry;
import ro.innerweather.journal.JournalRepository;
import ro.innerweather.questionnaire.QuestionnaireRepository;
import ro.innerweather.questionnaire.QuestionnaireRequest;
import ro.innerweather.questionnaire.QuestionnaireService;
import ro.innerweather.questionnaire.QuestionnaireType;
import ro.innerweather.therapist.LinkStatus;
import ro.innerweather.therapist.TherapistClientLink;
import ro.innerweather.therapist.TherapistClientLinkRepository;
import ro.innerweather.therapist.TherapistProfile;
import ro.innerweather.therapist.TherapistProfileRepository;
import ro.innerweather.therapist.TherapistStatus;
import ro.innerweather.user.Role;
import ro.innerweather.user.User;
import ro.innerweather.user.UserRepository;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Random;
import java.util.UUID;

// date pentru prezentare; ruleaza DOAR cu profilul "demo" si doar o data
@Slf4j
@Component
@Profile("demo")
@RequiredArgsConstructor
public class DemoDataSeeder implements CommandLineRunner {

    static final String PASSWORD = "demo12345";
    static final String INVITE_CODE = "SKY247";

    private static final String[] EMOTIONS = {"calm", "bucuros", "obosit", "anxios", "concentrat", "trist", "energic"};

    private final UserRepository users;
    private final TherapistProfileRepository therapists;
    private final TherapistClientLinkRepository links;
    private final CheckInRepository checkIns;
    private final JournalRepository journal;
    private final EncryptionService encryption;
    private final QuestionnaireService questionnaireService;
    private final QuestionnaireRepository questionnaires;
    private final AlertRepository alerts;
    private final PasswordEncoder passwordEncoder;

    // acelasi seed => aceleasi date la fiecare rulare
    private final Random random = new Random(42);

    @Override
    @Transactional
    public void run(String... args) {
        if (users.existsByEmail("admin@innerweather.ro")) {
            log.info("Demo data already present, skipping");
            return;
        }

        createUser("Admin", "admin@innerweather.ro", Role.ADMIN, "star:gold");

        User therapist = createUser("Dr. Ana Popescu", "terapeut@innerweather.ro", Role.THERAPIST, "owl:lilac");
        TherapistProfile profile = new TherapistProfile();
        profile.setUserId(therapist.getId());
        profile.setLicenseNumber("CPR-12345");
        profile.setStatus(TherapistStatus.APPROVED);
        profile.setInviteCode(INVITE_CODE);
        therapists.save(profile);

        // un terapeut in asteptare, ca adminul sa aiba ce aproba in demo
        User pending = createUser("Mihai Ionescu", "terapeut2@innerweather.ro", Role.THERAPIST, "moon:sky");
        TherapistProfile pendingProfile = new TherapistProfile();
        pendingProfile.setUserId(pending.getId());
        pendingProfile.setLicenseNumber("CPR-67890");
        therapists.save(pendingProfile);

        User client = createUser("Maria Client", "client@innerweather.ro", Role.CLIENT, "sun:violet");
        TherapistClientLink link = new TherapistClientLink();
        link.setTherapistId(therapist.getId());
        link.setClientId(client.getId());
        link.setStatus(LinkStatus.ACCEPTED);
        links.save(link);

        User user = createUser("Andrei User", "user@innerweather.ro", Role.USER, "cloud:mint");

        // clientul: incepe greu si se imbunatateste (bun pentru grafice)
        seedCheckIns(client, -0.5, 0.6);
        seedQuestionnaires(client.getId(),
                List.of(2, 2, 2, 1, 2, 1, 2, 1, 0), List.of(1, 1, 1, 1, 1, 0, 1, 0, 0),
                List.of(2, 2, 1, 2, 1, 2, 1), List.of(1, 1, 0, 1, 0, 1, 0));
        seedJournal(client, List.of(
                new String[]{"Prima sedinta", "Am vorbit despre stresul de la facultate. Ma simt putin mai usor."},
                new String[]{"O zi buna", "Am iesit la plimbare si am dormit 8 ore. Diferenta se simte."},
                new String[]{"Sesiunea", "Emotii mari inainte de examen, dar am folosit exercitiile de respiratie."}));

        // alerte pentru pagina terapeutului: una veche, vazuta, si una noua, nevazuta (badge)
        createAlert(client.getId(), therapist.getId(), AlertType.SELF_HARM, 25, true);
        createAlert(client.getId(), therapist.getId(), AlertType.TALK_REQUEST, 1, false);

        // userul simplu: relativ stabil
        seedCheckIns(user, 0.1, 0.2);
        seedJournal(user, List.<String[]>of(
                new String[]{"Gand de seara", "Zi linistita, am citit si am gatit."}));

        log.info("Demo data created. Password for all accounts: {} | therapist invite code: {}", PASSWORD, INVITE_CODE);
    }

    private User createUser(String name, String email, Role role, String avatar) {
        User u = new User();
        u.setDisplayName(name);
        u.setEmail(email);
        u.setPasswordHash(passwordEncoder.encode(PASSWORD));
        u.setRole(role);
        u.setAvatar(avatar);
        return users.save(u);
    }

    private void createAlert(UUID clientId, UUID therapistId, AlertType type, int daysAgo, boolean seen) {
        Alert alert = new Alert();
        alert.setClientId(clientId);
        alert.setTherapistId(therapistId);
        alert.setType(type);
        alert.setCreatedAt(Instant.now().minus(daysAgo, ChronoUnit.DAYS));
        if (seen) {
            alert.setSeenAt(alert.getCreatedAt().plus(2, ChronoUnit.HOURS));
        }
        alerts.save(alert);
    }

    // 30 de zile, 1-2 check-in-uri pe zi; starea creste liniar de la `start` la `end`
    private void seedCheckIns(User owner, double start, double end) {
        Instant today = Instant.now().truncatedTo(ChronoUnit.DAYS);
        for (int day = 29; day >= 0; day--) {
            double progress = (29 - day) / 29.0;
            double base = start + (end - start) * progress;
            int perDay = 1 + random.nextInt(2);
            for (int i = 0; i < perDay; i++) {
                CheckIn c = new CheckIn();
                c.setUser(owner);
                c.setEnergy(clamp(base + noise()));
                c.setPleasantness(clamp(base + noise()));
                c.setEmotionLabel(EMOTIONS[random.nextInt(EMOTIONS.length)]);
                c.setSleepHours(5.5 + random.nextInt(6) * 0.5);
                c.setMovement(random.nextBoolean());
                c.setCoffee(random.nextBoolean());
                c.setPeople(random.nextBoolean());
                c.setWorkSchool(random.nextInt(7) < 5);
                c.setScreenTimeMinutes(60 + random.nextInt(240));
                c.setCheckedInAt(today.minus(day, ChronoUnit.DAYS).plus(9 + i * 9, ChronoUnit.HOURS));
                checkIns.save(c);
            }
        }
    }

    // trece prin QuestionnaireService ca scorul si severitatea sa fie calculate la fel ca in aplicatie
    private void seedQuestionnaires(UUID userId, List<Integer> phqOld, List<Integer> phqNew,
                                    List<Integer> gadOld, List<Integer> gadNew) {
        submit(userId, QuestionnaireType.PHQ9, phqOld, 25);
        submit(userId, QuestionnaireType.GAD7, gadOld, 25);
        submit(userId, QuestionnaireType.PHQ9, phqNew, 3);
        submit(userId, QuestionnaireType.GAD7, gadNew, 3);
    }

    private void submit(UUID userId, QuestionnaireType type, List<Integer> answers, int daysAgo) {
        var saved = questionnaireService.submit(userId, new QuestionnaireRequest(type, answers));
        questionnaires.findById(saved.id()).ifPresent(q ->
                q.setTakenAt(Instant.now().minus(daysAgo, ChronoUnit.DAYS)));
    }

    private void seedJournal(User owner, List<String[]> entries) {
        for (int i = 0; i < entries.size(); i++) {
            JournalEntry e = new JournalEntry();
            e.setUser(owner);
            e.setTitleEnc(encryption.encrypt(entries.get(i)[0]));
            e.setBodyEnc(encryption.encrypt(entries.get(i)[1]));
            e.setIv(new byte[0]); // iv-ul e inclus in campurile criptate
            Instant when = Instant.now().minus(20 - i * 8L, ChronoUnit.DAYS);
            e.setCreatedAt(when);
            e.setUpdatedAt(when);
            journal.save(e);
        }
    }

    private double noise() {
        return (random.nextDouble() - 0.5) * 0.5;
    }

    private static double clamp(double v) {
        return Math.round(Math.max(-1, Math.min(1, v)) * 100) / 100.0;
    }
}
