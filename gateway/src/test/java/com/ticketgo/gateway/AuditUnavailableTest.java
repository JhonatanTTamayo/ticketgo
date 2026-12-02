package com.ticketgo.gateway;

import java.io.IOException;
import okhttp3.mockwebserver.MockResponse;
import okhttp3.mockwebserver.MockWebServer;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.reactive.AutoConfigureWebTestClient;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.reactive.server.WebTestClient;

/** Auditoría completamente apagada (conexión rechazada): el Gateway debe seguir sirviendo. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@AutoConfigureWebTestClient
class AuditUnavailableTest {

    private static final MockWebServer business = startBusinessServer();

    private static MockWebServer startBusinessServer() {
        try {
            MockWebServer mock = new MockWebServer();
            mock.enqueue(new MockResponse().setResponseCode(200).setBody("{\"ok\":true}")
                    .setHeader("Content-Type", "application/json"));
            mock.start();
            return mock;
        } catch (IOException e) {
            throw new IllegalStateException(e);
        }
    }

    @DynamicPropertySource
    static void properties(DynamicPropertyRegistry registry) {
        String url = business.url("/").toString().replaceAll("/$", "");
        registry.add("AUTH_SERVICE_URL", () -> url);
        registry.add("TICKETGO_SERVICE_URL", () -> url);
        // Puerto 1: nadie escucha, la conexión es rechazada de inmediato.
        registry.add("AUDIT_SERVICE_URL", () -> "http://localhost:1");
        registry.add("JWT_SECRET", () -> TestTokens.SECRET);
        registry.add("AUDIT_INGEST_KEY", () -> "k".repeat(40));
    }

    @AfterAll
    static void stop() throws IOException {
        business.shutdown();
    }

    @Autowired
    private WebTestClient client;

    @Test
    void laPeticionDelUsuarioNoDependeDeAuditoria() {
        client.get().uri("/api/ticketgo/eventos")
                .header("Authorization", "Bearer " + TestTokens.valid("u1", "ADMIN"))
                .exchange()
                .expectStatus().isOk();
    }

    @Test
    void siUnMicroservicioEstaCaidoResponde503ConFormatoUniforme() {
        client.get().uri("/api/audit/events")
                .header("Authorization", "Bearer " + TestTokens.valid("u1", "ADMIN"))
                .exchange()
                .expectStatus().isEqualTo(503)
                .expectBody().jsonPath("$.statusCode").isEqualTo(503);
    }
}
