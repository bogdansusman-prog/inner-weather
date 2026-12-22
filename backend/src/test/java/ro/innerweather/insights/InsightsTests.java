package ro.innerweather.insights;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import ro.innerweather.IntegrationTest;

import static org.hamcrest.Matchers.closeTo;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class InsightsTests extends IntegrationTest {

    @Test
    void insightsWorkWithoutData() throws Exception {
        String token = registerUser(uniqueEmail());

        mvc.perform(get("/api/insights").header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.checkIn.totalCheckIns30d").value(0))
                .andExpect(jsonPath("$.topEmotions.length()").value(0));
    }

    @Test
    void insightsAverageCheckIns() throws Exception {
        String token = registerUser(uniqueEmail());
        for (String body : new String[]{
                "{\"energy\": 0.2, \"pleasantness\": 0.4, \"emotionLabel\": \"calm\"}",
                "{\"energy\": 0.6, \"pleasantness\": 0.0, \"emotionLabel\": \"calm\"}"}) {
            mvc.perform(post("/api/check-ins")
                            .header(HttpHeaders.AUTHORIZATION, bearer(token))
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(body))
                    .andExpect(status().isCreated());
        }

        mvc.perform(get("/api/insights").header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.checkIn.totalCheckIns7d").value(2))
                // media din baza de date poate avea zecimale de rotunjire (0.39999...)
                .andExpect(jsonPath("$.checkIn.avgEnergy7d").value(closeTo(0.4, 0.0001)))
                .andExpect(jsonPath("$.topEmotions[0].emotionLabel").value("calm"))
                .andExpect(jsonPath("$.topEmotions[0].count").value(2));
    }

    @Test
    void pdfExportWorks() throws Exception {
        String token = registerUser(uniqueEmail());

        mvc.perform(get("/api/export/pdf").header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isOk())
                .andExpect(content().contentType("application/pdf"));
    }
}
