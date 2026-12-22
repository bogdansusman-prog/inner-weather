package ro.innerweather.user;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import ro.innerweather.IntegrationTest;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// GDPR: dreptul de acces (export) si dreptul la stergere
class GdprTests extends IntegrationTest {

    @Test
    void exportContainsAllUserData() throws Exception {
        String email = uniqueEmail();
        String token = registerUser(email);

        mvc.perform(post("/api/check-ins")
                        .header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"energy": 0.4, "pleasantness": 0.6, "note": "export test"}
                                """))
                .andExpect(status().isCreated());

        mvc.perform(post("/api/journal")
                        .header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title": "Titlu secret", "body": "Continut cu diacritice: ăîșțâ"}
                                """))
                .andExpect(status().isCreated());

        mvc.perform(get("/api/me/export").header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=\"inner-weather-data.json\""))
                .andExpect(jsonPath("$.account.email").value(email))
                .andExpect(jsonPath("$.checkIns.length()").value(1))
                .andExpect(jsonPath("$.checkIns[0].note").value("export test"))
                // jurnalul apare decriptat, pentru ca e exportul propriilor date
                .andExpect(jsonPath("$.journal[0].title").value("Titlu secret"))
                .andExpect(jsonPath("$.journal[0].body").value("Continut cu diacritice: ăîșțâ"))
                .andExpect(jsonPath("$.questionnaires.length()").value(0))
                .andExpect(jsonPath("$.therapistLinks.length()").value(0));
    }

    @Test
    void deleteWithWrongPasswordIsRejected() throws Exception {
        String token = registerUser(uniqueEmail());

        mvc.perform(delete("/api/me")
                        .header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"password": "parola-gresita"}
                                """))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("INVALID_CREDENTIALS"));

        // contul inca exista
        mvc.perform(get("/api/me").header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isOk());
    }

    @Test
    void deleteRemovesAccountAndData() throws Exception {
        String email = uniqueEmail();
        String token = registerUser(email);

        mvc.perform(post("/api/check-ins")
                        .header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"energy": 0.1, "pleasantness": 0.1}
                                """))
                .andExpect(status().isCreated());

        mvc.perform(delete("/api/me")
                        .header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"password": "%s"}
                                """.formatted(PASSWORD)))
                .andExpect(status().isNoContent());

        // nu se mai poate loga
        mvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email": "%s", "password": "%s"}
                                """.formatted(email, PASSWORD)))
                .andExpect(status().isUnauthorized());

        // token-ul vechi nu mai gaseste contul
        mvc.perform(get("/api/me").header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void deleteWithoutPasswordReturnsFieldError() throws Exception {
        String token = registerUser(uniqueEmail());

        mvc.perform(delete("/api/me")
                        .header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.password").exists());
    }
}
