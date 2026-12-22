package ro.innerweather;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;

@Import(TestcontainersConfiguration.class)
// cheie de test pentru jurnal (doar pentru teste, nu e secreta)
@SpringBootTest(properties = "journal.encryption.key=MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY=")
class InnerWeatherBackendApplicationTests {

    @Test
    void contextLoads() {
    }

}
