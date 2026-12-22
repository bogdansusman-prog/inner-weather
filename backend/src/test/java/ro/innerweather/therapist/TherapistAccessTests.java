package ro.innerweather.therapist;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import ro.innerweather.IntegrationTest;

import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// terapeutul vede doar datele clientilor lui
class TherapistAccessTests extends IntegrationTest {

    @Autowired
    private TherapistReviewService reviews;

    // inregistreaza un terapeut si il aproba (ca adminul); intoarce token-ul si codul de invitatie
    private String[] approvedTherapist() throws Exception {
        String token = register("""
                {"name": "Terapeut", "email": "%s", "password": "%s",
                 "accountType": "THERAPIST", "licenseNumber": "CPR-1"}
                """.formatted(uniqueEmail(), PASSWORD));
        String code = reviews.approve(UUID.fromString(myId(token))).inviteCode();
        return new String[]{token, code};
    }

    private String client(String inviteCode) throws Exception {
        return register("""
                {"name": "Client", "email": "%s", "password": "%s",
                 "accountType": "CLIENT", "therapistCode": "%s"}
                """.formatted(uniqueEmail(), PASSWORD, inviteCode));
    }

    @Test
    void therapistSeesOwnClientData() throws Exception {
        String[] therapist = approvedTherapist();
        String clientToken = client(therapist[1]);
        String clientId = myId(clientToken);

        mvc.perform(post("/api/check-ins")
                        .header(HttpHeaders.AUTHORIZATION, bearer(clientToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"energy": 0.3, "pleasantness": -0.2, "emotionLabel": "obosit"}
                                """))
                .andExpect(status().isCreated());

        mvc.perform(get("/api/therapist/clients").header(HttpHeaders.AUTHORIZATION, bearer(therapist[0])))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].id").value(clientId));

        mvc.perform(get("/api/therapist/clients/" + clientId + "/check-ins")
                        .header(HttpHeaders.AUTHORIZATION, bearer(therapist[0])))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].emotionLabel").value("obosit"));

        mvc.perform(get("/api/therapist/clients/" + clientId + "/insights")
                        .header(HttpHeaders.AUTHORIZATION, bearer(therapist[0])))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.checkIn.totalCheckIns7d").value(1));

        mvc.perform(get("/api/therapist/clients/" + clientId + "/questionnaires")
                        .header(HttpHeaders.AUTHORIZATION, bearer(therapist[0])))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void otherTherapistCannotSeeClient() throws Exception {
        String[] therapist = approvedTherapist();
        String[] other = approvedTherapist();
        String clientId = myId(client(therapist[1]));

        mvc.perform(get("/api/therapist/clients/" + clientId + "/check-ins")
                        .header(HttpHeaders.AUTHORIZATION, bearer(other[0])))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("NOT_FOUND"));

        mvc.perform(get("/api/therapist/clients").header(HttpHeaders.AUTHORIZATION, bearer(other[0])))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void nonTherapistIsForbidden() throws Exception {
        String userToken = registerUser(uniqueEmail());

        mvc.perform(get("/api/therapist/clients").header(HttpHeaders.AUTHORIZATION, bearer(userToken)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("FORBIDDEN"));
    }

    @Test
    void onlyClientsCanRequestLinks() throws Exception {
        String[] therapist = approvedTherapist();
        String userToken = registerUser(uniqueEmail());

        mvc.perform(post("/api/links").param("inviteCode", therapist[1])
                        .header(HttpHeaders.AUTHORIZATION, bearer(userToken)))
                .andExpect(status().isForbidden());
    }

    @Test
    void acceptedLinkGivesAccessAndPendingIsNotAValidDecision() throws Exception {
        String[] therapist = approvedTherapist();
        String[] other = approvedTherapist();
        // clientul e al primului terapeut, apoi cere legatura si cu al doilea
        String clientToken = client(therapist[1]);
        String clientId = myId(clientToken);

        String linkBody = mvc.perform(post("/api/links").param("inviteCode", other[1])
                        .header(HttpHeaders.AUTHORIZATION, bearer(clientToken)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        String linkId = com.jayway.jsonpath.JsonPath.read(linkBody, "$.id");

        // inainte de acceptare, al doilea terapeut nu are acces
        mvc.perform(get("/api/therapist/clients/" + clientId + "/check-ins")
                        .header(HttpHeaders.AUTHORIZATION, bearer(other[0])))
                .andExpect(status().isNotFound());

        mvc.perform(patch("/api/links/" + linkId + "/status").param("status", "PENDING")
                        .header(HttpHeaders.AUTHORIZATION, bearer(other[0])))
                .andExpect(status().isBadRequest());

        mvc.perform(patch("/api/links/" + linkId + "/status").param("status", "ACCEPTED")
                        .header(HttpHeaders.AUTHORIZATION, bearer(other[0])))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ACCEPTED"));

        mvc.perform(get("/api/therapist/clients/" + clientId + "/check-ins")
                        .header(HttpHeaders.AUTHORIZATION, bearer(other[0])))
                .andExpect(status().isOk());
    }
}
