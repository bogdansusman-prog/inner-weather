<p align="center">
  <img src="frontend/public/icon-192.png" width="96" alt="Iconița Inner Weather" />
</p>

<h1 align="center">Inner Weather</h1>

<p align="center">
  <b>Cum e vremea înăuntrul tău azi?</b><br/>
  O aplicație web pentru starea emoțională: un check-in zilnic pe o hartă a vremii,<br/>
  jurnal privat, chestionare validate, exerciții de calmare și legătura cu terapeutul tău.
</p>

<p align="center">
  <img src="docs/screenshots/02-home.png" width="860" alt="Pagina Home" />
</p>

> Inner Weather nu pune diagnostice și nu înlocuiește terapia. Dacă ești în pericol, sună la **112**.
> Linii de sprijin gratuite în România: DepreHUB 0374 456 420 (non-stop), Telefonul Antisuicid 0800 801 200, Telefonul Copilului 116 111.

## Cuprins

- [Ce face aplicația](#ce-face-aplicația)
- [Capturi de ecran](#capturi-de-ecran)
- [Tehnologii](#tehnologii)
- [Pornire rapidă](#pornire-rapidă)
- [Conturi demo](#conturi-demo)
- [Structura proiectului](#structura-proiectului)
- [Arhitectura și diagramele](#arhitectura-și-diagramele)
- [Securitate și confidențialitate](#securitate-și-confidențialitate)
- [Echipa](#echipa)

## Ce face aplicația

Starea de spirit e descrisă ca o vreme, pe două axe: **energie** (sus / jos) și **cât de plăcut e** (stânga / dreapta).

| | Energie mare | Energie mică |
|---|---|---|
| **Plăcut** | ☀️ Însorit (Sunny) | 🌤️ Calm |
| **Neplăcut** | ⛈️ Furtunos (Stormy) | 🌫️ Ceață (Foggy) |

### Pentru orice utilizator
- **Check-in zilnic**: atingi harta vremii, iar aplicația îți mulțumește și te duce în Home. Poți adăuga oricând check-in-uri în plus.
- **Home**: vremea de azi, săptămâna curentă și o comparație cu săptămâna trecută.
- **History**: zi / săptămână / lună, un cerc cu „mixul vremii”, o idee pentru perioada aleasă și un rezumat pe 7 și 30 de zile.
- **Jurnal**: intrări private, **criptate pe server** (AES-GCM). Terapeutul nu le vede niciodată.
- **Chestionare PHQ-9 și GAD-7**: textele oficiale, în engleză și română, cu scor și severitate. Dacă cineva răspunde altceva decât „Deloc” la întrebarea 9 din PHQ-9, primul lucru pe care îl vede e un mesaj de sprijin.
- **I need to talk**: un mesaj gata scris către cineva drag (WhatsApp, SMS, email), liniile de sprijin și, dacă ai terapeut, **„Let my therapist know”**.
- **Games / Calm corner**: respirație ghidată (calmare rapidă și exerciții zilnice), exercițiul **5-4-3-2-1** (cele cinci simțuri, pe rând) și „Clear the fog”, cu dragonul Zmeuț ascuns în nori.
- **About us**: ce este aplicația, cine a făcut-o și liniile de sprijin.
- **Settings**: limba (EN / RO), tema (Light / Midnight purple), avatarul, numele, notificările push, reamintirea zilnică de la 20:00, descărcarea datelor (PDF și JSON) și ștergerea contului.

### Pentru terapeut
- Un **cod de invitație** pe care îl dau clienții la înregistrare.
- **Alerte**: când un client cere să vorbească sau răspunde la întrebarea 9 din PHQ-9, terapeutul primește o notificare push și un card „Needs your attention”.
- **Clienții**: vremea pe ultimele 30 de zile, mediile și istoricul chestionarelor, dar fără jurnal.
- Acceptă sau refuză cererile noi de conectare.

### Pentru admin
- Aprobă sau respinge conturile de terapeut, după numărul de licență.

## Capturi de ecran

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/01-checkin.png" width="420" alt="Check-in"/><br/>Check-in zilnic</td>
    <td align="center"><img src="docs/screenshots/03-history.png" width="420" alt="History"/><br/>History și mixul vremii</td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/04-journal.png" width="420" alt="Jurnal"/><br/>Jurnalul (criptat)</td>
    <td align="center"><img src="docs/screenshots/06-questionnaire.png" width="420" alt="Chestionar"/><br/>Chestionarul PHQ-9</td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/07-talk.png" width="420" alt="I need to talk"/><br/>I need to talk</td>
    <td align="center"><img src="docs/screenshots/05-games.png" width="420" alt="Games"/><br/>Calm corner</td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/09-therapist-clients.png" width="420" alt="Clienții terapeutului"/><br/>Terapeut: alerte și clienți</td>
    <td align="center"><img src="docs/screenshots/10-therapist-client.png" width="420" alt="Fișa clientului"/><br/>Terapeut: fișa unui client</td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/08-settings.png" width="420" alt="Settings"/><br/>Settings</td>
    <td align="center"><img src="docs/screenshots/11-home-midnight.png" width="420" alt="Tema Midnight"/><br/>Tema Midnight purple</td>
  </tr>
</table>

Pe telefon, în română:

<p align="center">
  <img src="docs/screenshots/13-mobile-checkin.png" width="240" alt="Check-in pe telefon"/>
  <img src="docs/screenshots/14-mobile-home-ro.png" width="240" alt="Home pe telefon, în română"/>
  <img src="docs/screenshots/15-mobile-history-ro.png" width="240" alt="History pe telefon, în română"/>
</p>

## Tehnologii

| Parte | Tehnologii |
|---|---|
| **Frontend** | React 19, TypeScript, Vite, CSS simplu (fără framework), i18n propriu EN / RO |
| **Backend** | Java 21+, Spring Boot 4.1, Spring Security (JWT), Spring Data JPA / Hibernate, Flyway |
| **Bază de date** | PostgreSQL 16 (Docker) |
| **Notificări** | Firebase Cloud Messaging: Admin SDK pe server, JS SDK + service worker în browser |
| **Altele** | iText (raport PDF), Bucket4j (limită la login), Swagger / OpenAPI, Docker Compose, GitHub Actions (testele backend-ului) |

## Pornire rapidă

Ai nevoie de **Java 21+**, **Node.js 20+** și **Docker** (pentru PostgreSQL).

### 1. Backend

Variabile de mediu (în IntelliJ: Run configuration → Environment variables):

| Variabilă | Obligatorie | Ce e |
|---|---|---|
| `JOURNAL_ENCRYPTION_KEY` | da | cheia AES-256 pentru jurnal, generată cu `openssl rand -base64 32` |
| `SPRING_PROFILES_ACTIVE=demo` | nu | creează conturile și datele demo |
| `FIREBASE_CREDENTIALS` | nu | calea către cheia de server Firebase (JSON); fără ea, aplicația pornește fără notificări push |

```bash
cd backend
./mvnw spring-boot:run
```

PostgreSQL pornește singur în Docker (port 5433), iar migrările Flyway se aplică automat.

- API: http://localhost:8080
- Swagger: http://localhost:8080/swagger-ui.html

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

Aplicația pornește pe **http://localhost:5173**. Vite trimite cererile `/api/*` către backend.

Detalii complete (Docker fără Java, teste, lista de endpoint-uri) găsești în [PORNIRE.md](PORNIRE.md).

> Cheile secrete (`JOURNAL_ENCRYPTION_KEY`, JSON-ul Firebase de server) nu se pun niciodată în repo.
> Configurația web Firebase și cheia VAPID din `frontend/src/push/firebase.ts` sunt publice prin natura lor.

## Conturi demo

Pornește backend-ul cu `SPRING_PROFILES_ACTIVE=demo`. Parola e **`demo12345`** pentru toate conturile.

| Email | Rol |
|---|---|
| `client@innerweather.ro` | client, cu 30 de zile de istoric |
| `terapeut@innerweather.ro` | terapeut aprobat (cod `SKY247`) |
| `terapeut2@innerweather.ro` | terapeut care așteaptă aprobarea |
| `user@innerweather.ro` | utilizator simplu |
| `admin@innerweather.ro` | admin |

**Notificările se testează cu două browsere**, de exemplu Chrome pentru terapeut și Edge pentru client:
1. Terapeutul: Settings → Turn on notifications.
2. Clientul: I need to talk → Let my therapist know.
3. Terapeutul primește notificarea „A client would like to talk”.

## Structura proiectului

```
inner-weather/
├── backend/                  Spring Boot
│   └── src/main/java/ro/innerweather/
│       ├── auth/             login, înregistrare, JWT
│       ├── user/             profil, GDPR (export, ștergere cont)
│       ├── checkin/          check-in, Weather
│       ├── journal/          jurnal criptat
│       ├── questionnaire/    PHQ-9, GAD-7
│       ├── insights/         medii pe 7 / 30 de zile
│       ├── export/           raport PDF
│       ├── therapist/        legături client–terapeut, clienții terapeutului, admin
│       ├── alert/            alerte, POST /api/talk
│       ├── push/             token-uri FCM, PushService, reamintire zilnică
│       ├── common/           securitate, erori, OpenAPI
│       └── demo/             datele demo
├── frontend/                 React + Vite
│   ├── public/               iconițe, push-sw.js (service worker)
│   └── src/
│       ├── api/              apelurile către backend
│       ├── features/         paginile și ferestrele
│       ├── push/             notificări (Firebase)
│       ├── i18n/             en.ts, ro.ts
│       ├── theme/ design/ sky/
├── docs/
│   ├── diagrams/             diagramele draw.io + png/
│   ├── lighthouse/           rapoartele Lighthouse
│   └── screenshots/
├── docker-compose.yml
└── PORNIRE.md
```

## Arhitectura și diagramele

Fișierele sursă sunt în [`docs/diagrams`](docs/diagrams) și se deschid cu [draw.io](https://app.diagrams.net). Fiecare fișier are mai multe pagini.

### Arhitectura

![Arhitectura](docs/diagrams/png/architecture.png)

### Diagrame de pachete

![Pachete backend](docs/diagrams/png/packages-backend.png)

![Pachete frontend](docs/diagrams/png/packages-frontend.png)

### Diagrame de clase

![Modelul de date](docs/diagrams/png/classes-domain.png)

![Serviciile backend-ului](docs/diagrams/png/classes-services.png)

### Diagrame de secvență

<details open>
<summary><b>Login</b></summary>

![Login](docs/diagrams/png/sequence-login.png)
</details>

<details>
<summary><b>Check-in zilnic</b></summary>

![Check-in](docs/diagrams/png/sequence-checkin.png)
</details>

<details>
<summary><b>PHQ-9 cu răspuns la întrebarea 9 → alertă pentru terapeut</b></summary>

![PHQ-9 și alerta](docs/diagrams/png/sequence-phq9-alert.png)
</details>

<details>
<summary><b>I need to talk → Let my therapist know</b></summary>

![I need to talk](docs/diagrams/png/sequence-talk.png)
</details>

<details>
<summary><b>Pornirea notificărilor push</b></summary>

![Notificări](docs/diagrams/png/sequence-push.png)
</details>

### Diagrame de stări

<details open>
<summary><b>Legătura client–terapeut</b></summary>

![Legătura client–terapeut](docs/diagrams/png/state-link.png)
</details>

<details>
<summary><b>Contul de terapeut</b></summary>

![Contul de terapeut](docs/diagrams/png/state-therapist.png)
</details>

<details>
<summary><b>Alerta</b></summary>

![Alerta](docs/diagrams/png/state-alert.png)
</details>

<details>
<summary><b>Notificările pe un browser</b></summary>

![Notificările](docs/diagrams/png/state-push.png)
</details>

<details>
<summary><b>Check-in-ul zilnic în aplicație</b></summary>

![Check-in zilnic](docs/diagrams/png/state-checkin.png)
</details>

<details>
<summary><b>Fereastra unui chestionar</b></summary>

![Chestionar](docs/diagrams/png/state-questionnaire.png)
</details>

## Securitate și confidențialitate

- **Autentificare**: JWT de scurtă durată, plus refresh token salvat pe server doar ca hash. Login-ul are o limită de încercări.
- **Roluri**: USER, CLIENT, THERAPIST, ADMIN. Fiecare cerere a terapeutului verifică dacă acel client chiar e al lui.
- **Jurnal**: criptat cu AES-GCM în baza de date. Nu e trimis niciodată terapeutului.
- **Alerte**: notificarea nu spune nici cine e clientul, nici ce a răspuns, pentru că apare și pe ecranul blocat.
- **GDPR**: descarci toate datele (JSON) și îți ștergi contul cu tot ce ține de el, după ce îți confirmi parola.
- **Notificări**: la Log out token-ul se șterge de pe server, ca următorul om de pe același browser să nu primească notificările tale.

## Echipa

| | Rol |
|---|---|
| **Bogdan Susman** | frontend (React), design, diagrame |
| **Alin-Grigore Pop** | backend (Spring Boot), bază de date, securitate |

Proiect realizat pentru disciplina **Inginerie Software**, 2026.

---

<sub>
PHQ-9 și GAD-7 au fost concepute de dr. Robert L. Spitzer, dr. Janet B.W. Williams, dr. Kurt Kroenke și colegii acestora, pe baza unui grant educațional din partea Pfizer Inc. Nu e nevoie de permisiune pentru reproducere, traducere, afișare sau distribuire.
Fontul DejaVu folosit în raportul PDF are licență liberă (vezi <code>backend/src/main/resources/fonts</code>).
</sub>
