package ro.innerweather.push;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import ro.innerweather.user.UserRepository;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.UUID;

// in fiecare seara la 20:00 (ora Romaniei) amintim de check-in celor care nu l-au facut azi
@Slf4j
@Component
@RequiredArgsConstructor
public class DailyReminderJob {

    static final ZoneId ZONE = ZoneId.of("Europe/Bucharest");

    private final UserRepository users;
    private final PushService push;

    @Scheduled(cron = "0 0 20 * * *", zone = "Europe/Bucharest")
    public void sendDailyReminders() {
        if (!push.isEnabled()) {
            log.info("Daily reminder skipped: push notifications are disabled");
            return;
        }
        List<UUID> userIds = usersToRemind(startOfToday());
        userIds.forEach(id -> push.sendToUser(id, "Inner Weather", "How is your inner weather today?",
                Map.of("type", "DAILY_REMINDER")));
        log.info("Daily reminder sent to {} users", userIds.size());
    }

    // ziua incepe la miezul noptii in Romania, nu in UTC
    static Instant startOfToday() {
        return LocalDate.now(ZONE).atStartOfDay(ZONE).toInstant();
    }

    List<UUID> usersToRemind(Instant since) {
        return users.findIdsToRemind(since);
    }
}
