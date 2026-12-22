package ro.innerweather.push;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import ro.innerweather.IntegrationTest;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class PushTokenTests extends IntegrationTest {

    @Autowired
    private PushTokenRepository tokens;

    @Test
    void registeringTwiceKeepsOneTokenAndDeleteRemovesIt() throws Exception {
        String token = registerUser(uniqueEmail());
        UUID userId = UUID.fromString(myId(token));
        String body = """
                {"token": "device-token-123", "deviceType": "ANDROID"}
                """;

        for (int i = 0; i < 2; i++) {
            mvc.perform(post("/api/push/token")
                            .header(HttpHeaders.AUTHORIZATION, bearer(token))
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(body))
                    .andExpect(status().isNoContent());
        }
        assertThat(tokens.findByUserId(userId)).hasSize(1);

        mvc.perform(delete("/api/push/token").param("token", "device-token-123")
                        .header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isNoContent());
        assertThat(tokens.findByUserId(userId)).isEmpty();
    }

    @Test
    void unknownDeviceTypeIsRejected() throws Exception {
        String token = registerUser(uniqueEmail());

        mvc.perform(post("/api/push/token")
                        .header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"token": "abc", "deviceType": "TOASTER"}
                                """))
                .andExpect(status().isBadRequest());
    }
}
