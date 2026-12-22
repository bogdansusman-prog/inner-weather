package ro.innerweather.push;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

// token-ul primit de aplicatie de la Firebase pentru device-ul curent
public record PushTokenRequest(
        @NotBlank @Size(max = 4096) String token,
        @Pattern(regexp = "ANDROID|IOS|WEB|UNKNOWN") String deviceType) {
}
