package ro.innerweather.common;

import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;

// porneste job-urile @Scheduled (reamintirea zilnica de check-in)
@Configuration
@EnableScheduling
public class SchedulingConfig {
}
