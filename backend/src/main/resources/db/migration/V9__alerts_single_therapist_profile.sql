-- ============================================================
-- 1. O singura sursa pentru terapeutul unui client: legaturile
-- ============================================================

-- clientii inregistrati cu codul terapeutului devin legaturi ACCEPTED
INSERT INTO therapist_client_links (therapist_id, client_id, status)
SELECT u.therapist_id, u.id, 'ACCEPTED'
FROM users u
WHERE u.therapist_id IS NOT NULL
ON CONFLICT (therapist_id, client_id) DO UPDATE SET status = 'ACCEPTED', updated_at = now();

-- cel mult un terapeut activ pe client: pastram legatura acceptata cea mai recenta, restul devin ENDED
UPDATE therapist_client_links l
SET status = 'ENDED', updated_at = now()
WHERE l.status = 'ACCEPTED'
  AND EXISTS (SELECT 1
              FROM therapist_client_links n
              WHERE n.client_id = l.client_id
                AND n.status = 'ACCEPTED'
                AND (n.updated_at > l.updated_at OR (n.updated_at = l.updated_at AND n.id > l.id)));

CREATE UNIQUE INDEX uq_tcl_one_active_therapist
    ON therapist_client_links (client_id)
    WHERE status = 'ACCEPTED';

ALTER TABLE therapist_client_links
    ADD CONSTRAINT chk_tcl_status CHECK (status IN ('PENDING', 'ACCEPTED', 'REJECTED', 'ENDED'));

-- coloana veche nu mai e folosita (indexul ei dispare odata cu ea)
ALTER TABLE users DROP COLUMN therapist_id;

-- ============================================================
-- 2. Profil: nume mai lung, avatar, reamintire zilnica
-- ============================================================
ALTER TABLE users ALTER COLUMN display_name TYPE VARCHAR(100);
ALTER TABLE users ADD COLUMN avatar VARCHAR(32);
ALTER TABLE users ADD COLUMN daily_reminder BOOLEAN NOT NULL DEFAULT TRUE;

-- ============================================================
-- 3. Alerte pentru terapeut (PHQ-9 intrebarea 9 si "I need to talk")
--    Alerta nu contine raspunsurile, doar tipul.
-- ============================================================
CREATE TABLE alerts (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id    UUID        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    therapist_id UUID        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    type         VARCHAR(20) NOT NULL CHECK (type IN ('SELF_HARM', 'TALK_REQUEST')),
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    seen_at      TIMESTAMPTZ
);

CREATE INDEX idx_alerts_therapist ON alerts (therapist_id, created_at DESC);
CREATE INDEX idx_alerts_client ON alerts (client_id, type, created_at DESC);
