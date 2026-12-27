package ro.innerweather.user;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

// toate campurile sunt optionale: ce lipseste (null) ramane neschimbat
public record UpdateProfileRequest(
        @Size(max = 100) String displayName,
        // "" = inapoi la initiala (sterge avatarul)
        @Pattern(regexp = "|(sun|cloud|moon|star|drop|rainbow|ax|owl):(violet|lilac|rose|mint|gold|sky)",
                message = "Avatar must look like icon:color, e.g. sun:violet, or be empty")
        String avatar,
        Boolean dailyReminder) {
}
