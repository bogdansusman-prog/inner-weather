# Pornirea proiectului Inner Weather

## Cerinte

- Java 21
- Maven (sau foloseste `./mvnw`)
- PostgreSQL 16 (port 5433, baza de date: `innerweather`, user: `iw`, parola: `iw`)

## Variabile de mediu obligatorii

### `JOURNAL_ENCRYPTION_KEY`

Cheia AES-256 pentru criptarea intrarilor din jurnal. **Trebuie setata inainte de pornire.**

Generare cheie noua:
```bash
openssl rand -base64 32
```

Setare temporara (terminal curent):
```bash
export JOURNAL_ENCRYPTION_KEY=<cheia_generata>
```

Setare permanenta (Linux/macOS):
```bash
echo 'export JOURNAL_ENCRYPTION_KEY=<cheia_generata>' >> ~/.bashrc
source ~/.bashrc
```

## Pornire

```bash
export JOURNAL_ENCRYPTION_KEY=<cheia_ta> && export JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64 && ./mvnw spring-boot:run
```

## Nota Java

Daca sistemul tau foloseste Java > 21 implicit, seteaza JAVA_HOME explicit:
```bash
export JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64
```
