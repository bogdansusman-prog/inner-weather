package ro.innerweather.alert;

import jakarta.validation.constraints.NotNull;

// { "seen": true } marcheaza alerta ca vazuta; { "seen": false } o face din nou nevazuta
public record AlertSeenRequest(@NotNull Boolean seen) {
}
