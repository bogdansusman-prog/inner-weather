package ro.innerweather.user;

import ro.innerweather.checkin.CheckInResponse;
import ro.innerweather.journal.JournalResponse;
import ro.innerweather.questionnaire.QuestionnaireResponseDto;
import ro.innerweather.therapist.TherapistClientLinkResponse;

import java.time.Instant;
import java.util.List;

// toate datele unui utilizator (GDPR - dreptul de acces)
public record DataExport(
        Instant exportedAt,
        MeResponse account,
        List<CheckInResponse> checkIns,
        List<QuestionnaireResponseDto> questionnaires,
        List<JournalResponse> journal,
        List<TherapistClientLinkResponse> therapistLinks) {
}
