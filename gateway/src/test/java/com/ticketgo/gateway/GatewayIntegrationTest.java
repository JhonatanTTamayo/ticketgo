package com.ticketgo.gateway;

import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.function.Predicate;
import okhttp3.mockwebserver.Dispatcher;
import okhttp3.mockwebserver.MockResponse;
import okhttp3.mockwebserver.MockWebServer;
import okhttp3.mockwebserver.RecordedRequest;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.reactive.AutoConfigureWebTestClient;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.reactive.server.WebTestClient;

/**
 * Pruebas de integración: el Gateway real contra un servidor simulado que hace de
 * Auth, TicketGo y Auditoría a la vez.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@AutoConfigureWebTestClient
class GatewayIntegrationTest {

    private static final String AUDIT_KEY = "k".repeat(40);
    private static final ObjectMapper JSON = new ObjectMapper();

    // Lo que reciben los "microservicios" y lo que recibe Auditoría, por separado.
    private static final LinkedBlockingQueue<RecordedRequest> downstreamRequests = new LinkedBlockingQueue<>();
    private static final LinkedBlockingQueue<RecordedRequest> auditRequests = new LinkedBlockingQueue<>();
    private static final AtomicInteger auditStatus = new AtomicInteger(201);
    private static final MockWebServer server = startServer();

    private static MockWebServer startServer() {
        try {
            MockWebServer mock = new MockWebServer();
            mock.setDispatcher(new Dispatcher() {
                @Override
                public MockResponse dispatch(RecordedRequest request) {
                    boolean isAuditIngest = "POST".equals(request.getMethod())
                            && "/api/audit/events".equals(request.getPath());
                    if (isAuditIngest) {
                        auditRequests.add(request);
                        return new MockResponse().setResponseCode(auditStatus.get());
                    }
                    downstreamRequests.add(request);
                    return new MockResponse().setResponseCode(200)
                            .setHeader("Content-Type", "application/json")
                            .setBody("{\"ok\":true}");
                }
            });
            mock.start();
            return mock;
        } catch (IOException e) {
            throw new IllegalStateException(e);
        }
    }

    @DynamicPropertySource
    static void properties(DynamicPropertyRegistry registry) {
        String url = server.url("/").toString().replaceAll("/$", "");
        registry.add("AUTH_SERVICE_URL", () -> url);
        registry.add("TICKETGO_SERVICE_URL", () -> url);
        registry.add("AUDIT_SERVICE_URL", () -> url);
        registry.add("JWT_SECRET", () -> TestTokens.SECRET);
        registry.add("AUDIT_INGEST_KEY", () -> AUDIT_KEY);
    }

    @AfterAll
    static void stopServer() throws IOException {
        server.shutdown();
    }

    @Autowired
    private WebTestClient client;

    @BeforeEach
    void reset() {
        downstreamRequests.clear();
        auditRequests.clear();
        auditStatus.set(201);
    }

    // ---------- Autenticación ----------

    @Test
    void sinTokenResponde401ConFormatoUniforme() {
        client.get().uri("/api/ticketgo/eventos").exchange()
                .expectStatus().isUnauthorized()
                .expectBody()
                .jsonPath("$.statusCode").isEqualTo(401)
                .jsonPath("$.message").isNotEmpty()
                .jsonPath("$.timestamp").isNotEmpty()
                .jsonPath("$.path").isEqualTo("/api/ticketgo/eventos");
        assertThat(downstreamRequests).isEmpty();
    }

    @Test
    void tokenMalformadoResponde401() {
        assertUnauthorized("Bearer esto-no-es-un-jwt");
    }

    @Test
    void tokenVencidoResponde401() {
        assertUnauthorized("Bearer " + TestTokens.expired("u1", "ADMIN"));
    }

    @Test
    void tokenFirmadoConOtroSecretoResponde401() {
        assertUnauthorized("Bearer " + TestTokens.signedWith(TestTokens.OTHER_SECRET, "u1", "ADMIN"));
    }

    @Test
    void tokenSinFirmaResponde401() {
        assertUnauthorized("Bearer " + TestTokens.unsigned("u1", "ADMIN"));
    }

    @Test
    void tokenConRolDesconocidoResponde401() {
        assertUnauthorized("Bearer " + TestTokens.valid("u1", "SUPERUSUARIO"));
    }

    @Test
    void loginYRegistroSonPublicos() {
        client.post().uri("/api/auth/login").bodyValue("{}").exchange().expectStatus().isOk();
        client.post().uri("/api/auth/register").bodyValue("{}").exchange().expectStatus().isOk();
        assertThat(downstreamRequests).hasSize(2);
    }

    @Test
    void otrasRutasDeAuthExigenToken() {
        client.get().uri("/api/auth/me").exchange().expectStatus().isUnauthorized();
        client.get().uri("/api/auth/login").exchange().expectStatus().isUnauthorized();
    }

    @Test
    void rutaConTraversalSeRechaza() {
        client.get().uri(uriBuilder -> uriBuilder.replacePath("/api/auth/login/../users").build())
                .exchange().expectStatus().isBadRequest();
    }

    // ---------- Enrutamiento ----------

    @Test
    void tokenValidoEnrutaACadaMicroservicioConservandoLaRuta() throws InterruptedException {
        String bearer = "Bearer " + TestTokens.valid("u1", "ADMIN");
        for (String path : new String[] {"/api/auth/me", "/api/ticketgo/eventos", "/api/audit/events"}) {
            client.get().uri(path).header("Authorization", bearer).exchange()
                    .expectStatus().isOk()
                    .expectBody().jsonPath("$.ok").isEqualTo(true);
            RecordedRequest received = downstreamRequests.poll(3, TimeUnit.SECONDS);
            assertThat(received).isNotNull();
            assertThat(received.getPath()).isEqualTo(path);
            // Los microservicios vuelven a verificar el JWT, así que debe llegar intacto.
            assertThat(received.getHeader("Authorization")).isEqualTo(bearer);
        }
    }

    @Test
    void rutaDesconocidaResponde404ConFormatoUniforme() {
        client.get().uri("/api/otra-cosa").header("Authorization", "Bearer " + TestTokens.valid("u1", "ADMIN"))
                .exchange()
                .expectStatus().isNotFound()
                .expectBody().jsonPath("$.statusCode").isEqualTo(404);
    }

    // ---------- Auditoría de solo lectura y clave interna ----------

    @Test
    void escribirEventosPorLaViaPublicaResponde403() {
        client.post().uri("/api/audit/events")
                .header("Authorization", "Bearer " + TestTokens.valid("u1", "ADMIN"))
                .bodyValue("{}").exchange()
                .expectStatus().isForbidden();
        assertThat(downstreamRequests).isEmpty();
    }

    @Test
    void laClaveInternaDeAuditoriaDelClienteNoLlegaAlMicroservicio() throws InterruptedException {
        client.get().uri("/api/ticketgo/eventos")
                .header("Authorization", "Bearer " + TestTokens.valid("u1", "CLIENTE"))
                .header("x-audit-key", "clave-falsa")
                .exchange().expectStatus().isOk();
        RecordedRequest received = downstreamRequests.poll(3, TimeUnit.SECONDS);
        assertThat(received).isNotNull();
        assertThat(received.getHeader("x-audit-key")).isNull();
    }

    // ---------- Reporte a Auditoría ----------

    @Test
    void reportaLaPeticionAutenticadaConUsuarioRolYResultado() throws Exception {
        client.get().uri("/api/ticketgo/eventos?pagina=2")
                .header("Authorization", "Bearer " + TestTokens.valid("user-42", "ORGANIZADOR"))
                .exchange().expectStatus().isOk();

        RecordedRequest request = awaitAudit(e -> "/api/ticketgo/eventos".equals(text(e, "ruta")));
        assertThat(request.getHeader("x-audit-key")).isEqualTo(AUDIT_KEY);
        JsonNode event = JSON.readTree(request.getBody().readUtf8());
        assertThat(text(event, "tipo")).isEqualTo("REQUEST");
        assertThat(text(event, "servicioOrigen")).isEqualTo("gateway");
        assertThat(text(event, "accion")).isEqualTo("REQUEST");
        assertThat(text(event, "usuarioId")).isEqualTo("user-42");
        assertThat(text(event, "usuarioEmail")).isEqualTo("user-42@ticketgo.com");
        assertThat(text(event, "rol")).isEqualTo("ORGANIZADOR");
        assertThat(text(event, "metodo")).isEqualTo("GET");
        assertThat(event.get("codigoRespuesta").asInt()).isEqualTo(200);
        assertThat(text(event, "ocurridoEn")).isNotEmpty();
        // La query string no se guarda: podría contener datos sensibles.
        assertThat(text(event, "ruta")).doesNotContain("?");
    }

    @Test
    void tambienReportaLasPeticionesRechazadasSinUsuario() throws Exception {
        client.get().uri("/api/ticketgo/rechazada").exchange().expectStatus().isUnauthorized();

        RecordedRequest request = awaitAudit(e -> "/api/ticketgo/rechazada".equals(text(e, "ruta")));
        JsonNode event = JSON.readTree(request.getBody().readUtf8());
        assertThat(event.get("codigoRespuesta").asInt()).isEqualTo(401);
        assertThat(event.has("usuarioId")).isFalse();
        assertThat(event.has("rol")).isFalse();
    }

    @Test
    void reportaElLoginPublico() throws Exception {
        client.post().uri("/api/auth/login").bodyValue("{}").exchange().expectStatus().isOk();

        RecordedRequest request = awaitAudit(e -> "/api/auth/login".equals(text(e, "ruta")));
        JsonNode event = JSON.readTree(request.getBody().readUtf8());
        assertThat(text(event, "metodo")).isEqualTo("POST");
        assertThat(event.has("usuarioId")).isFalse();
    }

    @Test
    void siAuditoriaFallaLaPeticionDelUsuarioSigueFuncionando() throws Exception {
        auditStatus.set(500);
        client.get().uri("/api/ticketgo/eventos/falla-auditoria")
                .header("Authorization", "Bearer " + TestTokens.valid("u1", "ADMIN"))
                .exchange().expectStatus().isOk();
        // Se intentó reportar, pero el error de Auditoría no llegó al usuario.
        assertThat(awaitAudit(e -> "/api/ticketgo/eventos/falla-auditoria".equals(text(e, "ruta")))).isNotNull();
    }

    @Test
    void elHealthCheckEsPublicoYNoSeAudita() throws Exception {
        client.get().uri("/actuator/health").exchange().expectStatus().isOk();
        assertThat(auditRequests.poll(700, TimeUnit.MILLISECONDS)).isNull();
    }

    // ---------- Utilidades ----------

    private void assertUnauthorized(String authorizationHeader) {
        client.get().uri("/api/ticketgo/eventos").header("Authorization", authorizationHeader)
                .exchange().expectStatus().isUnauthorized();
        assertThat(downstreamRequests).isEmpty();
    }

    /** Los eventos viajan en segundo plano, así que se espera al que cumpla la condición. */
    private RecordedRequest awaitAudit(Predicate<JsonNode> matches) throws Exception {
        long deadline = System.currentTimeMillis() + 5_000;
        while (System.currentTimeMillis() < deadline) {
            RecordedRequest request = auditRequests.poll(200, TimeUnit.MILLISECONDS);
            if (request != null && matches.test(JSON.readTree(request.getBody().peek().readUtf8()))) {
                return request;
            }
        }
        throw new AssertionError("No llegó el evento de auditoría esperado");
    }

    private static String text(JsonNode node, String field) {
        return node.hasNonNull(field) ? node.get(field).asText() : "";
    }
}
