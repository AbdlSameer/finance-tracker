package finance.handler;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpHandler;
import finance.store.DataStore;
import org.json.JSONObject;

import java.io.IOException;

public class SummaryHandler implements HttpHandler {
    private final DataStore store = DataStore.getInstance();

    @Override
    public void handle(HttpExchange exchange) throws IOException {
        HandlerUtil.addCors(exchange);
        if ("OPTIONS".equalsIgnoreCase(exchange.getRequestMethod())) {
            exchange.sendResponseHeaders(204, -1);
            return;
        }
        try {
            JSONObject summary = store.getSummary();
            HandlerUtil.sendJson(exchange, 200, summary);
        } catch (Exception e) {
            HandlerUtil.sendJson(exchange, 500, new JSONObject().put("error", e.getMessage()));
        }
    }
}
