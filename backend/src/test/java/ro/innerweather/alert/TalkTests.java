package ro.innerweather.alert;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;
import ro.innerweather.IntegrationTest;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// butonul "I need to talk"
class TalkTests extends IntegrationTest {

    private ResultActions talk(String token) throws Exception {
        return mvc.perform(post("/api/talk").header(HttpHeaders.AUTHORIZATION, bearer(token)));
    }

    @Test
    void withoutTherapistNobodyIsNotified() throws Exception {
        talk(registerUser(uniqueEmail()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.notified").value(false));
    }

    @Test
    void withTherapistCreatesOneAlertEvenIfPressedTwice() throws Exception {
        String[] therapist = approvedTherapist();
        String clientToken = client(therapist[1]);

        talk(clientToken).andExpect(status().isOk()).andExpect(jsonPath("$.notified").value(true));
        talk(clientToken).andExpect(status().isOk()).andExpect(jsonPath("$.notified").value(true));

        mvc.perform(get("/api/therapist/alerts").header(HttpHeaders.AUTHORIZATION, bearer(therapist[0])))
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].type").value("TALK_REQUEST"));
    }

    @Test
    void afterTherapistSawItANewRequestCreatesANewAlert() throws Exception {
        String[] therapist = approvedTherapist();
        String clientToken = client(therapist[1]);
        talk(clientToken).andExpect(jsonPath("$.notified").value(true));

        String body = mvc.perform(get("/api/therapist/alerts")
                        .header(HttpHeaders.AUTHORIZATION, bearer(therapist[0])))
                .andReturn().getResponse().getContentAsString();
        String alertId = JsonPath.read(body, "$[0].id");
        mvc.perform(patch("/api/therapist/alerts/" + alertId)
                        .header(HttpHeaders.AUTHORIZATION, bearer(therapist[0]))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"seen\": true}"))
                .andExpect(status().isNoContent());

        talk(clientToken).andExpect(jsonPath("$.notified").value(true));

        mvc.perform(get("/api/therapist/alerts").param("unseen", "true")
                        .header(HttpHeaders.AUTHORIZATION, bearer(therapist[0])))
                .andExpect(jsonPath("$.length()").value(1));
        mvc.perform(get("/api/therapist/alerts").header(HttpHeaders.AUTHORIZATION, bearer(therapist[0])))
                .andExpect(jsonPath("$.length()").value(2));
    }
}
