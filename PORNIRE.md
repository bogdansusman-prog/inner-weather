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
Migrarile Flyway (V1-V9) se aplica automat.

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

Terapeutul demo are o alerta nevazuta ("I need to talk") si una veche, vazuta.

Datele se creeaza o singura data; la urmatoarele porniri nu se dubleaza.
Daca vrei sa le refaci de la zero (sterge TOATE datele locale):
```bash
docker compose -f compose.yaml down -v
```

## Notificari push (optional)

Fara cheie, aplicatia merge normal si doar scrie in log "Push notifications disabled".
Ca sa trimita notificari reale prin Firebase Cloud Messaging:

1. Pune JSON-ul de service account (il are Bogdan) in `.secrets/firebase.json`, in radacina proiectului.
   Folderul `.secrets/` e in `.gitignore`: cheia nu se pune niciodata pe git sau pe chat.
2. Porneste backend-ul cu calea catre fisier:
```bash
export FIREBASE_CREDENTIALS=../.secrets/firebase.json
./mvnw spring-boot:run
```
In log trebuie sa apara `Push notifications enabled`.

Ce trimite backend-ul:
- terapeutului: o alerta cand un client raspunde peste 0 la PHQ-9 intrebarea 9 sau apasa "I need to talk"
  (textul notificarii nu contine numele clientului, pentru ca apare si pe ecranul blocat);
- in fiecare seara la 20:00 (ora Romaniei): reamintirea de check-in, doar celor care au reamintirea pornita
  si nu au facut check-in in ziua respectiva.

## Pornire completa in Docker (fara Java instalat)

Din radacina proiectului:
```bash
cp .env.example .env      # apoi completeaza JOURNAL_ENCRYPTION_KEY si JWT_SECRET
docker compose up --build
```
Porneste PostgreSQL si backend-ul pe http://localhost:8080. Cu `SPRING_PROFILES_ACTIVE=demo` in `.env` se creeaza si datele demo.
Pentru notificari push in Docker: pune cheia in `.secrets/firebase.json` si completeaza `FIREBASE_CREDENTIALS` in `.env` (orice valoare nevida).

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
| GET | /api/me | logat | contul curent (inclusiv avatar si dailyReminder) |
| PATCH | /api/me | logat | schimba displayName (1-100), avatar (`icon:culoare`; textul gol `""` il sterge) si dailyReminder; campurile lipsa raman la fel |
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
| POST | /api/talk | logat | "I need to talk": `{"notified": true}` daca terapeutul a fost anuntat, `false` daca nu exista terapeut |
| POST | /api/links?inviteCode= | CLIENT | cerere de legatura catre un terapeut |
| GET | /api/links/my | logat | cererile clientului |
| DELETE | /api/links/my | logat | clientul se dezleaga de terapeutul activ |
| GET | /api/links/requests | logat | cererile primite de terapeut |
| PATCH | /api/links/{id}/status?status= | terapeutul | ACCEPTED sau REJECTED; la ACCEPTED, legatura veche a clientului devine ENDED |
| GET | /api/therapist/clients | THERAPIST | clientii terapeutului |
| GET | /api/therapist/clients/{id}/check-ins | THERAPIST | check-in-urile clientului |
| GET | /api/therapist/clients/{id}/questionnaires | THERAPIST | chestionarele clientului |
| GET | /api/therapist/clients/{id}/insights | THERAPIST | statisticile clientului |
| DELETE | /api/therapist/clients/{id} | THERAPIST | terapeutul renunta la client |
| GET | /api/therapist/alerts?unseen=true | THERAPIST | alertele terapeutului (SELF_HARM, TALK_REQUEST), cele mai noi primele |
| PATCH | /api/therapist/alerts/{id} | THERAPIST | `{"seen": true}` marcheaza alerta ca vazuta |
| GET | /api/admin/therapists/pending | ADMIN | terapeuti care asteapta aprobare |
| POST | /api/admin/therapists/{id}/approve sau /reject | ADMIN | aproba / respinge un terapeut |

Jurnalul unui client nu e vizibil terapeutului.

Un client are cel mult un terapeut activ (legatura ACCEPTED). Clientul inregistrat cu codul terapeutului
e legat direct; un client poate cere din nou legatura dupa ce a fost respinsa sau incheiata (ENDED).
Alertele nu contin raspunsurile clientului, doar tipul; terapeutul vede chestionarul prin endpoint-ul lui.
