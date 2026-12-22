package ro.innerweather.push;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import ro.innerweather.IntegrationTest;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// cine primeste reamintirea de la 20:00
class DailyReminderTests extends IntegrationTest {

    @Autowired
    private DailyReminderJob job;

    @Autowired
    private PushService push;

    private String userWithDevice() throws Exception {
        String token = registerUser(uniqueEmail());
        mvc.perform(post("/api/push/token")
                        .header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"token\": \"device-" + UUID.randomUUID() + "\", \"deviceType\": \"ANDROID\"}"))
                .andExpect(status().isNoContent());
        return token;
    }

    @Test
    void remindsOnlyUsersWithDeviceReminderOnAndNoCheckInToday() throws Exception {
        String remind = userWithDevice();

        String checkedIn = userWithDevice();
        mvc.perform(post("/api/check-ins")
                        .header(HttpHeaders.AUTHORIZATION, bearer(checkedIn))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"energy\": 0.1, \"pleasantness\": 0.1}"))
                .andExpect(status().isCreated());

        String reminderOff = userWithDevice();
        mvc.perform(patch("/api/me")
                        .header(HttpHeaders.AUTHORIZATION, bearer(reminderOff))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"dailyReminder\": false}"))
                .andExpect(status().isOk());

        String noDevice = registerUser(uniqueEmail());

        Instant startOfToday = DailyReminderJob.startOfToday();
        List<UUID> toRemind = job.usersToRemind(startOfToday);

        assertThat(toRemind).contains(UUID.fromString(myId(remind)));
        assertThat(toRemind).doesNotContain(
                UUID.fromString(myId(checkedIn)),
                UUID.fromString(myId(reminderOff)),
                UUID.fromString(myId(noDevice)));
    }

    @Test
    void withoutFirebaseCredentialsPushIsDisabledAndJobDoesNotFail() {
        assertThat(push.isEnabled()).isFalse();
        assertThatCode(() -> job.sendDailyReminders()).doesNotThrowAnyException();
    }
}
