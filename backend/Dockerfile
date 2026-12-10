# syntax=docker/dockerfile:1

# Stage 1: build the jar
FROM eclipse-temurin:21-jdk-alpine AS build
WORKDIR /app

# Copy the wrapper and pom first, so the dependency download stays cached
# when only the source code changes.
COPY .mvn/ .mvn/
COPY mvnw pom.xml ./
RUN chmod +x mvnw
COPY src/ src/

RUN ./mvnw -B -ntp clean package -DskipTests

# Stage 2: run the jar
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app

RUN addgroup -S skillbank \
    && adduser -S -G skillbank skillbank \
    && mkdir -p /app/uploads \
    && chown -R skillbank:skillbank /app

COPY --from=build --chown=skillbank:skillbank /app/target/*.jar app.jar

# The dev profile uses an in-memory H2 database that is dropped on restart.
# Default to the real MySQL profile and pass DB_URL, DB_USERNAME, DB_PASSWORD.
ENV SPRING_PROFILES_ACTIVE=mysql \
    UPLOAD_DIR=/app/uploads \
    JAVA_OPTS="-XX:MaxRAMPercentage=75"

USER skillbank
EXPOSE 8080
VOLUME ["/app/uploads"]

ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -jar app.jar"]
