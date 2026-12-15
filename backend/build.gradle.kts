plugins {
    kotlin("jvm") version "2.4.21"
    kotlin("plugin.spring") version "2.4.21"
    kotlin("plugin.jpa") version "2.4.21"
    kotlin("plugin.serialization") version "2.4.21"
    id("org.springframework.boot") version "4.2.0"
    id("io.spring.dependency-management") version "1.1.7"
    id("io.github.hexay.ktrs.ktlint") version "0.5.3"
    id("dev.detekt") version "2.0.0-alpha.7"
    jacoco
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

jacoco {
    // 0.8.14 is the first release that reads Java 25 class files.
    toolVersion = "0.8.16"
}

/** The least share of lines, branches and methods the backend tests must cover, as the frontend's tests must. */
val coverageMinimum = "0.80".toBigDecimal()
val coverageCounters = mapOf("LINE" to "lines", "BRANCH" to "branches", "METHOD" to "methods")

/**
 * Classes that only hold data, with no logic to test: the API's request and response bodies and the JPA entities.
 * Their property getters and setters count as methods, but serialization and Hibernate read the fields directly.
 * The `*Kt` classes beside them, which hold the mapping functions, still count.
 */
val dataOnlyClasses = listOf("Dto", "Request", "Entity", "LocalSession")
    .flatMap { name -> listOf("com/accountable/adapter/**/*$name.class", "com/accountable/adapter/**/*$name\$*.class") }

tasks.withType<JacocoReportBase>().configureEach {
    classDirectories.setFrom(classDirectories.files.map { fileTree(it) { exclude(dataOnlyClasses) } })
}

tasks.test {
    finalizedBy(tasks.jacocoTestReport)
}

tasks.jacocoTestReport {
    reports {
        csv.required = true
        html.required = true
        xml.required = false
    }
    finalizedBy("testSummary")
}

tasks.jacocoTestCoverageVerification {
    violationRules {
        rule {
            coverageCounters.keys.forEach { coverageCounter ->
                limit {
                    counter = coverageCounter
                    minimum = coverageMinimum
                }
            }
        }
    }
}

// Gradle prints nothing for tests that pass, and doesn't re-run them when nothing has changed, so this task says
// what the last run found: how many tests passed or failed, and how much of the code they covered.
tasks.register("testSummary") {
    group = "verification"
    description = "Prints the last backend test run's counts and coverage."
    val testTask = tasks.test
    val results = layout.buildDirectory.dir("test-results/test")
    val coverageCsv = tasks.jacocoTestReport.flatMap { it.reports.csv.outputLocation }
    doLast {
        val suites = results.get().asFile.listFiles { file -> file.extension == "xml" }.orEmpty()
            .mapNotNull { Regex("<testsuite [^>]*>").find(it.readText())?.value }
        fun total(attribute: String) =
            suites.sumOf { suite -> Regex("""\b$attribute="(\d+)"""").find(suite)?.groupValues?.get(1)?.toInt() ?: 0 }
        val tests = total("tests")
        val failed = total("failures") + total("errors")
        val skipped = total("skipped")
        val rerun = if (testTask.get().state.didWork) "" else " (not re-run: nothing changed since the last run)"
        logger.lifecycle("Backend tests$rerun: $tests run, ${tests - failed - skipped} passed, $failed failed, $skipped skipped")

        val csv = coverageCsv.get().asFile
        if (!csv.exists()) return@doLast
        val rows = csv.readLines()
        val columns = rows.first().split(",")
        val classes = rows.drop(1).map { it.split(",") }
        fun covered(counter: String, label: String): String {
            val missed = classes.sumOf { it[columns.indexOf("${counter}_MISSED")].toLong() }
            val hit = classes.sumOf { it[columns.indexOf("${counter}_COVERED")].toLong() }
            val percent = if (missed + hit == 0L) 100.0 else 100.0 * hit / (missed + hit)
            return "$label %.1f%%".format(percent)
        }
        logger.lifecycle(
            "Backend coverage: ${coverageCounters.entries.joinToString(", ") { covered(it.key, it.value) }} " +
                "(at least ${coverageMinimum.movePointRight(2).toInt()}% each). Report: build/reports/jacoco/test/html/index.html",
        )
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
    dependsOn("check-quick", tasks.jacocoTestCoverageVerification)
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
