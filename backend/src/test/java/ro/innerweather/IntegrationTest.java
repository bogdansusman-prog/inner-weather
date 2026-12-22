package ro.innerweather;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;
import ro.innerweather.therapist.TherapistReviewService;

import java.util.UUID;

import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// baza pentru testele de integrare: porneste toata aplicatia pe un PostgreSQL real (Testcontainers)
// si trimite cereri HTTP simulate prin MockMvc, cu tot cu filtrele de securitate
// cheie de test pentru jurnal (doar pentru teste, nu e secreta)
@SpringBootTest(properties = "journal.encryption.key=MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY=")
@Import(TestcontainersConfiguration.class)
public abstract class IntegrationTest {

    protected static final String PASSWORD = "parola-de-test-123";

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private TherapistReviewService therapistReviews;

    protected MockMvc mvc;

    @BeforeEach
    protected void setUpMockMvc() {
        mvc = MockMvcBuilders.webAppContextSetup(context)
                .apply(springSecurity())
                .build();
    }

    // email diferit la fiecare apel, ca testele sa nu se calce intre ele pe aceeasi baza
    protected String uniqueEmail() {
        return "user-" + UUID.randomUUID() + "@test.ro";
    }

    // inregistreaza un cont USER si intoarce access token-ul
    protected String registerUser(String email) throws Exception {
        String body = mvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name": "Test User", "email": "%s", "password": "%s", "accountType": "USER"}
                                """.formatted(email, PASSWORD)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.accessToken");
    }

    protected String bearer(String token) {
        return "Bearer " + token;
    }

    // inregistreaza un cont cu JSON-ul dat si intoarce access token-ul
    protected String register(String json) throws Exception {
        String body = mvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.accessToken");
    }

    // id-ul contului logat, citit din /api/me
    protected String myId(String token) throws Exception {
        String body = mvc.perform(get("/api/me").header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.id");
    }

    // inregistreaza un terapeut si il aproba (ca adminul); intoarce {token, cod de invitatie}
    protected String[] approvedTherapist() throws Exception {
        String token = register("""
                {"name": "Terapeut", "email": "%s", "password": "%s",
                 "accountType": "THERAPIST", "licenseNumber": "CPR-1"}
                """.formatted(uniqueEmail(), PASSWORD));
        String code = therapistReviews.approve(UUID.fromString(myId(token))).inviteCode();
        return new String[]{token, code};
    }

    // client inregistrat cu codul terapeutului (legatura e acceptata direct); intoarce token-ul
    protected String client(String inviteCode) throws Exception {
        return register("""
                {"name": "Client", "email": "%s", "password": "%s",
                 "accountType": "CLIENT", "therapistCode": "%s"}
                """.formatted(uniqueEmail(), PASSWORD, inviteCode));
    }
}
