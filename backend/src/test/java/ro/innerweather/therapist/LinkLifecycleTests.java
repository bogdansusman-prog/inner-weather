package ro.innerweather.therapist;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import ro.innerweather.IntegrationTest;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// un singur terapeut activ si dezlegarea (de catre client sau de catre terapeut)
class LinkLifecycleTests extends IntegrationTest {

    @Test
    void registeringWithCodeCreatesAnAcceptedLink() throws Exception {
        String[] therapist = approvedTherapist();
        String clientToken = client(therapist[1]);

        mvc.perform(get("/api/links/my").header(HttpHeaders.AUTHORIZATION, bearer(clientToken)))
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].status").value("ACCEPTED"));
    }

    @Test
    void clientCanUnlink() throws Exception {
        String[] therapist = approvedTherapist();
        String clientToken = client(therapist[1]);
        String clientId = myId(clientToken);

        mvc.perform(delete("/api/links/my").header(HttpHeaders.AUTHORIZATION, bearer(clientToken)))
                .andExpect(status().isNoContent());

        mvc.perform(get("/api/links/my").header(HttpHeaders.AUTHORIZATION, bearer(clientToken)))
                .andExpect(jsonPath("$[0].status").value("ENDED"));
        mvc.perform(get("/api/therapist/clients").header(HttpHeaders.AUTHORIZATION, bearer(therapist[0])))
                .andExpect(jsonPath("$.length()").value(0));
        mvc.perform(get("/api/therapist/clients/" + clientId + "/check-ins")
                        .header(HttpHeaders.AUTHORIZATION, bearer(therapist[0])))
                .andExpect(status().isNotFound());
        // fara terapeut, "I need to talk" nu mai anunta pe nimeni
        mvc.perform(post("/api/talk").header(HttpHeaders.AUTHORIZATION, bearer(clientToken)))
                .andExpect(jsonPath("$.notified").value(false));
    }

    @Test
    void unlinkWithoutTherapistIsHarmless() throws Exception {
        String token = registerUser(uniqueEmail());
        mvc.perform(delete("/api/links/my").header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isNoContent());
    }

    @Test
    void therapistCanRemoveOnlyOwnClient() throws Exception {
        String[] therapist = approvedTherapist();
        String[] other = approvedTherapist();
        String clientId = myId(client(therapist[1]));

        mvc.perform(delete("/api/therapist/clients/" + clientId)
                        .header(HttpHeaders.AUTHORIZATION, bearer(other[0])))
                .andExpect(status().isNotFound());

        mvc.perform(delete("/api/therapist/clients/" + clientId)
                        .header(HttpHeaders.AUTHORIZATION, bearer(therapist[0])))
                .andExpect(status().isNoContent());

        mvc.perform(delete("/api/therapist/clients/" + clientId)
                        .header(HttpHeaders.AUTHORIZATION, bearer(therapist[0])))
                .andExpect(status().isNotFound());
    }

    @Test
    void clientCanAskAgainAfterTheLinkEnded() throws Exception {
        String[] therapist = approvedTherapist();
        String clientToken = client(therapist[1]);
        String clientId = myId(clientToken);

        mvc.perform(delete("/api/links/my").header(HttpHeaders.AUTHORIZATION, bearer(clientToken)))
                .andExpect(status().isNoContent());

        String body = mvc.perform(post("/api/links").param("inviteCode", therapist[1])
                        .header(HttpHeaders.AUTHORIZATION, bearer(clientToken)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andReturn().getResponse().getContentAsString();
        String linkId = JsonPath.read(body, "$.id");

        // o cerere in asteptare nu se poate trimite de doua ori
        mvc.perform(post("/api/links").param("inviteCode", therapist[1])
                        .header(HttpHeaders.AUTHORIZATION, bearer(clientToken)))
                .andExpect(status().isConflict());

        mvc.perform(patch("/api/links/" + linkId + "/status").param("status", "ACCEPTED")
                        .header(HttpHeaders.AUTHORIZATION, bearer(therapist[0])))
                .andExpect(status().isOk());

        mvc.perform(get("/api/therapist/clients/" + clientId + "/check-ins")
                        .header(HttpHeaders.AUTHORIZATION, bearer(therapist[0])))
                .andExpect(status().isOk());
    }

    @Test
    void endedIsNotAValidDecision() throws Exception {
        String[] therapist = approvedTherapist();
        String[] other = approvedTherapist();
        String clientToken = client(therapist[1]);

        String body = mvc.perform(post("/api/links").param("inviteCode", other[1])
                        .header(HttpHeaders.AUTHORIZATION, bearer(clientToken)))
                .andReturn().getResponse().getContentAsString();
        String linkId = JsonPath.read(body, "$.id");

        mvc.perform(patch("/api/links/" + linkId + "/status").param("status", "ENDED")
                        .header(HttpHeaders.AUTHORIZATION, bearer(other[0])))
                .andExpect(status().isBadRequest());
    }

    @Test
    void requestsShowWhoTheClientIs() throws Exception {
        String[] therapist = approvedTherapist();
        String[] other = approvedTherapist();
        String clientToken = client(therapist[1]);

        mvc.perform(post("/api/links").param("inviteCode", other[1])
                        .header(HttpHeaders.AUTHORIZATION, bearer(clientToken)))
                .andExpect(status().isCreated());

        mvc.perform(get("/api/links/requests").header(HttpHeaders.AUTHORIZATION, bearer(other[0])))
                .andExpect(jsonPath("$[0].status").value("PENDING"))
                .andExpect(jsonPath("$[0].clientName").isNotEmpty())
                .andExpect(jsonPath("$[0].clientEmail").isNotEmpty());
    }

    @Test
    void clientIdentityIsHiddenAfterTheLinkEnds() throws Exception {
        String[] therapist = approvedTherapist();
        String clientToken = client(therapist[1]);

        mvc.perform(delete("/api/links/my").header(HttpHeaders.AUTHORIZATION, bearer(clientToken)))
                .andExpect(status().isNoContent());

        mvc.perform(get("/api/links/requests").header(HttpHeaders.AUTHORIZATION, bearer(therapist[0])))
                .andExpect(jsonPath("$[0].status").value("ENDED"))
                .andExpect(jsonPath("$[0].clientName").isEmpty())
                .andExpect(jsonPath("$[0].clientEmail").isEmpty());
    }

    @Test
    void clientIdentityIsHiddenAfterRejection() throws Exception {
        String[] therapist = approvedTherapist();
        String clientToken = client(approvedTherapist()[1]);

        String body = mvc.perform(post("/api/links").param("inviteCode", therapist[1])
                        .header(HttpHeaders.AUTHORIZATION, bearer(clientToken)))
                .andReturn().getResponse().getContentAsString();
        String linkId = JsonPath.read(body, "$.id");
        mvc.perform(patch("/api/links/" + linkId + "/status").param("status", "REJECTED")
                        .header(HttpHeaders.AUTHORIZATION, bearer(therapist[0])))
                .andExpect(status().isOk());

        mvc.perform(get("/api/links/requests").header(HttpHeaders.AUTHORIZATION, bearer(therapist[0])))
                .andExpect(jsonPath("$[0].status").value("REJECTED"))
                .andExpect(jsonPath("$[0].clientName").isEmpty())
                .andExpect(jsonPath("$[0].clientEmail").isEmpty());
    }

    // exportul GDPR al terapeutului contine datele lui, nu numele si emailurile clientilor
    @Test
    void therapistExportHasNoClientIdentity() throws Exception {
        String[] therapist = approvedTherapist();
        String clientToken = client(approvedTherapist()[1]);

        mvc.perform(post("/api/links").param("inviteCode", therapist[1])
                        .header(HttpHeaders.AUTHORIZATION, bearer(clientToken)))
                .andExpect(status().isCreated());

        mvc.perform(get("/api/me/export").header(HttpHeaders.AUTHORIZATION, bearer(therapist[0])))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.therapistLinks[0].status").value("PENDING"))
                .andExpect(jsonPath("$.therapistLinks[0].clientName").isEmpty())
                .andExpect(jsonPath("$.therapistLinks[0].clientEmail").isEmpty());
    }
}
