# Pornirea proiectului Inner Weather (backend)

Backend: Spring Boot 4, Java 21, PostgreSQL 16, Flyway. Codul e in `backend/`.

## Cerinte

- Java 21 (daca sistemul are implicit alta versiune, vezi "Nota Java" mai jos)
- Docker (porneste automat baza de date PostgreSQL)

## Variabila obligatorie: JOURNAL_ENCRYPTION_KEY

Cheia AES-256 cu care se cripteaza jurnalul. Fara ea backend-ul nu porneste.

Generare:
```bash
openssl rand -base64 32
```

Setare permanenta (Linux/macOS):
```bash
echo 'export JOURNAL_ENCRYPTION_KEY=<cheia_generata>' >> ~/.bashrc
source ~/.bashrc
```

Atentie: daca schimbi cheia, intrarile de jurnal deja salvate nu mai pot fi citite.

## Pornire (dezvoltare)

Din folderul `backend/`:
```bash
./mvnw spring-boot:run
```

Baza de date porneste singura in Docker, din `backend/compose.yaml` (port 5433, baza `innerweather`, user/parola `iw`/`iw`).
Migrarile Flyway (V1-V8) se aplica automat.

- API: http://localhost:8080
- Swagger (documentatia interactiva): http://localhost:8080/swagger-ui.html
- Health check: http://localhost:8080/api/health

### Nota Java

Daca `java -version` arata alta versiune decat 21, seteaza JAVA_HOME inainte:
```bash
export JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64
```

## Date demo (pentru prezentare)

```bash
./mvnw spring-boot:run -Dspring-boot.run.profiles=demo
```

Parola pentru toate conturile: `demo12345`

| Email | Rol |
|---|---|
| admin@innerweather.ro | admin |
| terapeut@innerweather.ro | terapeut aprobat (cod de invitatie `SKY247`) |
| terapeut2@innerweather.ro | terapeut in asteptare (adminul il poate aproba) |
| client@innerweather.ro | clientul terapeutului, 30 de zile de istoric care se imbunatateste |
| user@innerweather.ro | utilizator simplu |

Datele se creeaza o singura data; la urmatoarele porniri nu se dubleaza.

## Pornire completa in Docker (fara Java instalat)

Din radacina proiectului:
```bash
cp .env.example .env      # apoi completeaza JOURNAL_ENCRYPTION_KEY si JWT_SECRET
docker compose up --build
```
Porneste PostgreSQL si backend-ul pe http://localhost:8080. Cu `SPRING_PROFILES_ACTIVE=demo` in `.env` se creeaza si datele demo.

## Teste

```bash
cd backend
./mvnw verify
```
Testele pornesc un PostgreSQL temporar prin Testcontainers, deci Docker trebuie sa ruleze.
La fiecare push si pull request, GitHub Actions ruleaza testele si construieste imaginea Docker (`.github/workflows/backend.yml`).

## Endpoint-uri

Toate, in afara de `/api/auth/**` si `/api/health`, cer header-ul `Authorization: Bearer <accessToken>`.

| Metoda | Cale | Cine | Ce face |
|---|---|---|---|
| POST | /api/auth/register | oricine | cont nou (USER, CLIENT cu cod de terapeut, THERAPIST cu numar de licenta) |
| POST | /api/auth/login | oricine | login; dupa 5 parole gresite: 429 pentru 15 minute |
| POST | /api/auth/refresh | oricine | token nou pe baza refresh token-ului |
| POST | /api/auth/logout | oricine | invalideaza refresh token-ul |
| GET | /api/me | logat | contul curent |
| GET | /api/me/export | logat | GDPR: toate datele contului, ca fisier JSON |
| DELETE | /api/me | logat | GDPR: sterge contul si toate datele (cere parola) |
| POST / GET | /api/check-ins | logat | check-in nou / lista (implicit ultimele 30 de zile) |
| GET | /api/check-ins/calendar?month=2026-12 | logat | media pe fiecare zi din luna |
| GET / DELETE | /api/check-ins/{id} | logat | un check-in propriu |
| POST / GET | /api/questionnaires | logat | PHQ-9 / GAD-7 cu scor si severitate |
| GET / POST / PUT / DELETE | /api/journal | logat | jurnal criptat AES-GCM |
| GET | /api/insights | logat | medii pe 7/30 zile, emotii frecvente, ultimele chestionare |
| GET | /api/export/pdf | logat | raport PDF |
| POST / DELETE | /api/push/token | logat | inregistreaza / sterge token-ul de notificari al device-ului |
| POST | /api/links?inviteCode= | CLIENT | cerere de legatura catre un terapeut |
| GET | /api/links/my | logat | cererile clientului |
| GET | /api/links/requests | logat | cererile primite de terapeut |
| PATCH | /api/links/{id}/status?status= | terapeutul | ACCEPTED sau REJECTED |
| GET | /api/therapist/clients | THERAPIST | clientii terapeutului |
| GET | /api/therapist/clients/{id}/check-ins | THERAPIST | check-in-urile clientului |
| GET | /api/therapist/clients/{id}/questionnaires | THERAPIST | chestionarele clientului |
| GET | /api/therapist/clients/{id}/insights | THERAPIST | statisticile clientului |
| GET | /api/admin/therapists/pending | ADMIN | terapeuti care asteapta aprobare |
| POST | /api/admin/therapists/{id}/approve sau /reject | ADMIN | aproba / respinge un terapeut |

Jurnalul unui client nu e vizibil terapeutului.

## Ce nu e inca implementat

Trimiterea efectiva a notificarilor push. Token-urile device-urilor se salveaza deja (`/api/push/token`),
dar trimiterea prin Firebase Cloud Messaging are nevoie de cheia de service account a proiectului Firebase.
