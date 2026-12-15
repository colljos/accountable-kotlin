plugins {
    kotlin("jvm") version "2.4.21"
    kotlin("plugin.spring") version "2.4.21"
    kotlin("plugin.jpa") version "2.4.21"
    kotlin("plugin.serialization") version "2.4.21"
    id("org.springframework.boot") version "4.2.0"
    id("io.spring.dependency-management") version "1.1.7"
    id("io.github.hexay.ktrs.ktlint") version "0.5.3"
    id("dev.detekt") version "2.0.0-alpha.7"
}

detekt {
    config.setFrom(files("$projectDir/detekt.yml"))
    buildUponDefaultConfig = true
}

configurations.named("detekt") {
    resolutionStrategy.eachDependency {
        if (requested.group == "org.jetbrains.kotlin") {
            useVersion("2.4.10")
        }
    }
}

ktlint {
    version.set("1.8.0")
}

group = "com.accountable"
version = "0.1.0"

java {
    toolchain {
        languageVersion = JavaLanguageVersion.of(25)
    }
}

repositories {
    mavenCentral()
}

dependencies {
    implementation("org.springframework.boot:spring-boot-starter-webmvc")
    implementation("org.springframework.boot:spring-boot-starter-data-jpa")
    implementation("org.springframework.boot:spring-boot-starter-kotlinx-serialization-json")
    implementation("org.jetbrains.kotlin:kotlin-reflect")
    implementation("org.jetbrains.kotlinx:kotlinx-datetime:0.7.1")
    implementation("org.springframework.boot:spring-boot-starter-security-oauth2-resource-server")
    implementation("org.springframework.boot:spring-boot-starter-flyway")
    implementation("org.flywaydb:flyway-database-postgresql")
    runtimeOnly("org.postgresql:postgresql")
    runtimeOnly("com.h2database:h2")

    testImplementation("org.springframework.boot:spring-boot-starter-test")
    testImplementation(kotlin("test"))
    testRuntimeOnly("org.junit.platform:junit-platform-launcher")
}

kotlin {
    compilerOptions {
        freeCompilerArgs.addAll("-Xjsr305=strict", "-Xannotation-default-target=param-property")
        optIn.add("kotlin.time.ExperimentalTime")
    }
}

allOpen {
    annotation("jakarta.persistence.Entity")
    annotation("jakarta.persistence.MappedSuperclass")
    annotation("jakarta.persistence.Embeddable")
}

tasks.withType<Test> {
    useJUnitPlatform()
    testLogging {
        events("failed")
        exceptionFormat = org.gradle.api.tasks.testing.logging.TestExceptionFormat.FULL
    }
}

tasks.register("check-quick") {
    group = "verification"
    description = "Runs backend formatting and static analysis without tests."
    dependsOn("ktlintCheck", "detekt")
}

// The Docker build passes the built frontend, so the jar serves the pages as well as the API.
tasks.named<org.springframework.boot.gradle.tasks.bundling.BootJar>("bootJar") {
    providers.gradleProperty("frontendDist").orNull?.let { frontendDist ->
        from(frontendDist) { into("BOOT-INF/classes/static") }
    }
}

tasks.named("check") {
    dependsOn("check-quick")
}

tasks.named<org.springframework.boot.gradle.tasks.run.BootRun>("bootRun") {
    workingDir = projectDir
}

tasks.register<JavaExec>("seed") {
    group = "application"
    description = "Resets the local test-mode database to the sample data. It never touches Supabase."
    workingDir = projectDir
    classpath = sourceSets["main"].runtimeClasspath
    mainClass = "com.accountable.AccountableApplicationKt"
    args(
        "--spring.profiles.active=local",
        "--accountable.sample-data=reset-and-exit",
        "--spring.main.web-application-type=none",
        "--spring.main.banner-mode=off",
    )
}
