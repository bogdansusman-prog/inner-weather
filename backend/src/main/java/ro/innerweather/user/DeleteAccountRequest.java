package ro.innerweather.user;

import jakarta.validation.constraints.NotBlank;

// parola se cere din nou ca sa confirme stergerea contului
public record DeleteAccountRequest(@NotBlank String password) {
}
