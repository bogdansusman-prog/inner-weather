package ro.innerweather.user;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

// toate campurile sunt optionale: ce lipseste (null) ramane neschimbat
public record UpdateProfileRequest(
        @Size(max = 100) String displayName,
        @Pattern(regexp = "(sun|cloud|moon|star|drop|rainbow|ax|owl):(violet|lilac|rose|mint|gold|sky)",
                message = "Avatar must look like icon:color, e.g. sun:violet")
        String avatar,
        Boolean dailyReminder) {
}
