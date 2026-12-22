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
import ro.innerweather.user.UserRepository;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

// datele clientilor vazute de terapeut; jurnalul NU e expus niciodata.
// Un client e "al terapeutului" doar cat timp legatura lor e ACCEPTED.
@Service
@RequiredArgsConstructor
public class TherapistClientService {

    private final UserRepository users;
    private final TherapistClientLinkRepository links;
    private final TherapistClientLinkService linkService;
    private final CheckInService checkIns;
    private final QuestionnaireService questionnaires;
    private final InsightsService insights;

    @Transactional(readOnly = true)
    public List<ClientSummary> clients(UUID therapistId) {
        List<UUID> clientIds = links.findByTherapistIdAndStatus(therapistId, LinkStatus.ACCEPTED).stream()
                .map(TherapistClientLink::getClientId)
                .toList();
        return users.findAllById(clientIds).stream()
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
        if (!linkService.isActiveClient(therapistId, clientId)) {
            throw ApiException.notFound("Client not found");
        }
    }
}
