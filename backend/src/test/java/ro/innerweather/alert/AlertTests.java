package ro.innerweather.alert;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;
import ro.innerweather.IntegrationTest;

import static org.hamcrest.Matchers.notNullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// PHQ-9 intrebarea 9 > 0 => alerta SELF_HARM pentru terapeutul clientului
class AlertTests extends IntegrationTest {

    private ResultActions submitPhq9(String token, int question9) throws Exception {
        return mvc.perform(post("/api/questionnaires")
                .header(HttpHeaders.AUTHORIZATION, bearer(token))
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"type": "PHQ9", "answers": [1, 1, 1, 1, 1, 1, 1, 1, %d]}
                        """.formatted(question9)));
    }

    private ResultActions alerts(String therapistToken, boolean unseen) throws Exception {
        return mvc.perform(get("/api/therapist/alerts").param("unseen", String.valueOf(unseen))
                .header(HttpHeaders.AUTHORIZATION, bearer(therapistToken)));
    }

    @Test
    void selfHarmAnswerCreatesAlertOnlyWhenAboveZero() throws Exception {
        String[] therapist = approvedTherapist();
        String clientToken = client(therapist[1]);
        String clientId = myId(clientToken);

        submitPhq9(clientToken, 0).andExpect(status().isCreated())
                .andExpect(jsonPath("$.needsSupport").value(false));
        alerts(therapist[0], true).andExpect(jsonPath("$.length()").value(0));

        submitPhq9(clientToken, 2).andExpect(status().isCreated())
                .andExpect(jsonPath("$.needsSupport").value(true));
        alerts(therapist[0], true)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].type").value("SELF_HARM"))
                .andExpect(jsonPath("$[0].clientId").value(clientId))
                .andExpect(jsonPath("$[0].clientName").value("Client"))
                .andExpect(jsonPath("$[0].createdAt").exists())
                .andExpect(jsonPath("$[0].seenAt").doesNotExist())
                // alerta nu contine raspunsurile
                .andExpect(jsonPath("$[0].answers").doesNotExist());
    }

    @Test
    void alertsAreVisibleOnlyToTheirTherapist() throws Exception {
        String[] therapist = approvedTherapist();
        String[] other = approvedTherapist();
        String clientToken = client(therapist[1]);
        submitPhq9(clientToken, 1).andExpect(status().isCreated());

        String body = alerts(therapist[0], true).andReturn().getResponse().getContentAsString();
        String alertId = JsonPath.read(body, "$[0].id");

        alerts(other[0], false).andExpect(jsonPath("$.length()").value(0));
        mvc.perform(patch("/api/therapist/alerts/" + alertId)
                        .header(HttpHeaders.AUTHORIZATION, bearer(other[0]))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"seen\": true}"))
                .andExpect(status().isNotFound());

        mvc.perform(patch("/api/therapist/alerts/" + alertId)
                        .header(HttpHeaders.AUTHORIZATION, bearer(therapist[0]))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"seen\": true}"))
                .andExpect(status().isNoContent());

        alerts(therapist[0], true).andExpect(jsonPath("$.length()").value(0));
        alerts(therapist[0], false)
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].seenAt", notNullValue()));
    }

    @Test
    void clientWithoutTherapistStillGetsNeedsSupport() throws Exception {
        String token = registerUser(uniqueEmail());
        submitPhq9(token, 3).andExpect(status().isCreated())
                .andExpect(jsonPath("$.needsSupport").value(true));
    }

    @Test
    void onlyTherapistsSeeAlerts() throws Exception {
        String token = registerUser(uniqueEmail());
        mvc.perform(get("/api/therapist/alerts").header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isForbidden());
    }

    @Test
    void markSeenNeedsBody() throws Exception {
        String[] therapist = approvedTherapist();
        mvc.perform(patch("/api/therapist/alerts/" + java.util.UUID.randomUUID())
                        .header(HttpHeaders.AUTHORIZATION, bearer(therapist[0]))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest());
    }
}
