# Builds Accountable as one image: the Spring backend serving the API and the built frontend. Render runs it.

# 1. Node builds the frontend.
FROM node:24-slim AS frontend
WORKDIR /app
COPY package.json package-lock.json ./
COPY frontend/package.json frontend/
# Scripts are skipped: the root's only one installs git hooks, which an image doesn't need.
RUN npm ci --workspace frontend --ignore-scripts
COPY frontend frontend
RUN npm run build --workspace frontend

# 2. The JDK builds the jar, with the frontend inside it.
FROM eclipse-temurin:25-jdk AS backend
WORKDIR /app/backend
COPY backend/gradlew backend/settings.gradle.kts backend/build.gradle.kts backend/detekt.yml ./
COPY backend/gradle gradle
# Downloading the dependencies first lets Docker reuse them while only the source changes.
RUN ./gradlew --no-daemon --console=plain dependencies > /dev/null
COPY backend/src src
COPY --from=frontend /app/frontend/dist /tmp/frontend-dist
RUN ./gradlew --no-daemon --console=plain bootJar -PfrontendDist=/tmp/frontend-dist \
    && cp build/libs/accountable-backend-*[0-9].jar /app/accountable.jar

# 3. A JRE runs it, as a user without root rights, within the free plan's 512 MB.
FROM eclipse-temurin:25-jre
WORKDIR /app
RUN useradd --system --no-create-home accountable
COPY --from=backend /app/accountable.jar accountable.jar
USER accountable
EXPOSE 8080
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75", "-jar", "accountable.jar"]
