package ro.innerweather.user;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;
import ro.innerweather.IntegrationTest;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// PATCH /api/me: nume, avatar, reamintirea zilnica
class ProfileTests extends IntegrationTest {

    private ResultActions update(String token, String json) throws Exception {
        return mvc.perform(patch("/api/me")
                .header(HttpHeaders.AUTHORIZATION, bearer(token))
                .contentType(MediaType.APPLICATION_JSON)
                .content(json));
    }

    @Test
    void newAccountHasDefaults() throws Exception {
        String token = registerUser(uniqueEmail());
        mvc.perform(get("/api/me").header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(jsonPath("$.avatar").doesNotExist())
                .andExpect(jsonPath("$.dailyReminder").value(true));
    }

    @Test
    void updatesAllFields() throws Exception {
        String token = registerUser(uniqueEmail());

        update(token, """
                {"displayName": "  Bogdan  ", "avatar": "sun:violet", "dailyReminder": false}
                """)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Bogdan"))
                .andExpect(jsonPath("$.avatar").value("sun:violet"))
                .andExpect(jsonPath("$.dailyReminder").value(false));

        mvc.perform(get("/api/me").header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(jsonPath("$.name").value("Bogdan"))
                .andExpect(jsonPath("$.avatar").value("sun:violet"))
                .andExpect(jsonPath("$.dailyReminder").value(false));
    }

    @Test
    void missingFieldsStayTheSame() throws Exception {
        String token = registerUser(uniqueEmail());
        update(token, "{\"avatar\": \"owl:mint\"}").andExpect(status().isOk());

        update(token, "{\"dailyReminder\": false}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Test User"))
                .andExpect(jsonPath("$.avatar").value("owl:mint"))
                .andExpect(jsonPath("$.dailyReminder").value(false));
    }

    @Test
    void rejectsInvalidValues() throws Exception {
        String token = registerUser(uniqueEmail());

        update(token, "{\"avatar\": \"sun:black\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.avatar").exists());

        update(token, "{\"displayName\": \"   \"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.displayName").exists());

        update(token, "{\"displayName\": \"%s\"}".formatted("a".repeat(101)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.displayName").exists());
    }

    @Test
    void emptyAvatarGoesBackToTheInitial() throws Exception {
        String token = registerUser(uniqueEmail());
        update(token, "{\"avatar\": \"star:gold\"}").andExpect(status().isOk());

        update(token, "{\"avatar\": \"\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.avatar").doesNotExist());
    }
}
