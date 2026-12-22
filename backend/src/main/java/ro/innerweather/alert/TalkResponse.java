package ro.innerweather.alert;

// notified = true: terapeutul a fost anuntat; false: utilizatorul nu are terapeut (frontend-ul arata liniile de ajutor)
public record TalkResponse(boolean notified) {
}
