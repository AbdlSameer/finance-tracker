package finance.handler;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpHandler;
import finance.model.Budget;
import finance.store.DataStore;
import org.json.JSONArray;
import org.json.JSONObject;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.List;

public class BudgetHandler implements HttpHandler {
    private final DataStore store = DataStore.getInstance();

    @Override
    public void handle(HttpExchange exchange) throws IOException {
        HandlerUtil.addCors(exchange);
        if ("OPTIONS".equalsIgnoreCase(exchange.getRequestMethod())) {
            exchange.sendResponseHeaders(204, -1);
            return;
        }

        String method = exchange.getRequestMethod().toUpperCase();
        String path = exchange.getRequestURI().getPath();
        String[] parts = path.split("/");
        // /api/budgets or /api/budgets/{category}
        String category = parts.length >= 4 ? java.net.URLDecoder.decode(parts[3], StandardCharsets.UTF_8) : null;

        try {
            switch (method) {
                case "GET" -> {
                    List<Budget> budgets = store.getAllBudgets();
                    JSONArray arr = new JSONArray();
                    budgets.forEach(b -> arr.put(b.toJSON()));
                    HandlerUtil.sendJson(exchange, 200, arr);
                }
                case "POST", "PUT" -> {
                    String body = new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
                    JSONObject json = new JSONObject(body);
                    Budget b = Budget.fromJSON(json);
                    Budget saved = store.setBudget(b);
                    HandlerUtil.sendJson(exchange, 200, saved.toJSON());
                }
                case "DELETE" -> {
                    if (category == null || category.isEmpty()) {
                        HandlerUtil.sendJson(exchange, 400, new JSONObject().put("error", "Missing category"));
                        return;
                    }
                    boolean deleted = store.deleteBudget(category);
                    if (deleted) HandlerUtil.sendJson(exchange, 200, new JSONObject().put("message", "Deleted"));
                    else HandlerUtil.sendJson(exchange, 404, new JSONObject().put("error", "Not found"));
                }
                default -> HandlerUtil.sendJson(exchange, 405, new JSONObject().put("error", "Method not allowed"));
            }
        } catch (Exception e) {
            HandlerUtil.sendJson(exchange, 500, new JSONObject().put("error", e.getMessage()));
        }
    }
}
