package ro.innerweather.push;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record PushTokenRequest(
        @NotBlank String token,
        @Pattern(regexp = "ANDROID|IOS|WEB|UNKNOWN") String deviceType) {
}