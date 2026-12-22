package ro.innerweather.therapist;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ro.innerweather.checkin.CheckInResponse;
import ro.innerweather.checkin.CheckInService;
import ro.innerweather.common.ApiException;
import ro.innerweather.insights.InsightsService;
import ro.innerweather.insights.InsightsSummary;
import ro.innerweather.questionnaire.QuestionnaireResponseDto;
import ro.innerweather.questionnaire.QuestionnaireService;
import ro.innerweather.questionnaire.QuestionnaireType;
import ro.innerweather.user.User;
import ro.innerweather.user.UserRepository;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

// datele clientilor vazute de terapeut; jurnalul NU e expus niciodata
@Service
@RequiredArgsConstructor
public class TherapistClientService {

    private final UserRepository users;
    private final TherapistClientLinkRepository links;
    private final CheckInService checkIns;
    private final QuestionnaireService questionnaires;
    private final InsightsService insights;

    @Transactional(readOnly = true)
    public List<ClientSummary> clients(UUID therapistId) {
        Map<UUID, User> result = new LinkedHashMap<>();

        // clientii inregistrati direct cu codul terapeutului
        users.findByTherapistId(therapistId).forEach(u -> result.put(u.getId(), u));

        // clientii cu legatura acceptata
        links.findByTherapistId(therapistId).stream()
                .filter(l -> l.getStatus() == LinkStatus.ACCEPTED)
                .forEach(l -> users.findById(l.getClientId())
                        .ifPresent(u -> result.put(u.getId(), u)));

        return result.values().stream()
                .map(u -> new ClientSummary(u.getId(), u.getDisplayName(), u.getEmail()))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<CheckInResponse> checkIns(UUID therapistId, UUID clientId, Instant from, Instant to) {
        requireClient(therapistId, clientId);
        return checkIns.list(clientId, from, to);
    }

    @Transactional(readOnly = true)
    public List<QuestionnaireResponseDto> questionnaires(UUID therapistId, UUID clientId, QuestionnaireType type) {
        requireClient(therapistId, clientId);
        return questionnaires.getHistory(clientId, type);
    }

    @Transactional(readOnly = true)
    public InsightsSummary insights(UUID therapistId, UUID clientId) {
        requireClient(therapistId, clientId);
        return insights.getSummary(clientId);
    }

    // 404 (nu 403) ca sa nu dezvaluim ca un anumit user exista
    private void requireClient(UUID therapistId, UUID clientId) {
        boolean registeredWithCode = users.findById(clientId)
                .map(u -> therapistId.equals(u.getTherapistId()))
                .orElse(false);

        boolean acceptedLink = links.findByTherapistIdAndClientId(therapistId, clientId)
                .map(l -> l.getStatus() == LinkStatus.ACCEPTED)
                .orElse(false);

        if (!registeredWithCode && !acceptedLink) {
            throw ApiException.notFound("Client not found");
        }
    }
}
