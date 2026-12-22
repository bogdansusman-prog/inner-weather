# --- etapa 1: compilare (imagine cu Maven + JDK 21) ---
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app

# intai doar pom.xml, ca dependintele sa fie puse in cache si sa nu se descarce la fiecare schimbare de cod
COPY pom.xml .
RUN mvn -B -q dependency:go-offline

COPY src ./src
RUN mvn -B -q package -DskipTests

# --- etapa 2: rulare (doar JRE, imagine mica) ---
FROM eclipse-temurin:21-jre
WORKDIR /app

# aplicatia nu ruleaza ca root
RUN useradd --system --uid 1001 app
COPY --from=build /app/target/*.jar app.jar
USER app

EXPOSE 8080
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
