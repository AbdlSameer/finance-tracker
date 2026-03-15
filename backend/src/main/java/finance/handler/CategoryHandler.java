package finance.handler;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpHandler;
import org.json.JSONArray;
import org.json.JSONObject;

import java.io.IOException;
import java.util.List;

public class CategoryHandler implements HttpHandler {

    private static final List<JSONObject> CATEGORIES = List.of(
        cat("Food & Dining", "#FF6384"),
        cat("Transportation", "#36A2EB"),
        cat("Shopping", "#FFCE56"),
        cat("Entertainment", "#4BC0C0"),
        cat("Healthcare", "#9966FF"),
        cat("Housing & Utilities", "#FF9F40"),
        cat("Education", "#FF6384"),
        cat("Travel", "#36A2EB"),
        cat("Savings & Investments", "#4BC0C0"),
        cat("Salary", "#00C875"),
        cat("Freelance", "#0095FF"),
        cat("Business", "#9966FF"),
        cat("Gifts", "#FF6384"),
        cat("Other", "#C9CBCF")
    );

    private static JSONObject cat(String name, String color) {
        JSONObject o = new JSONObject();
        o.put("name", name);
        o.put("color", color);
        return o;
    }

    @Override
    public void handle(HttpExchange exchange) throws IOException {
        HandlerUtil.addCors(exchange);
        if ("OPTIONS".equalsIgnoreCase(exchange.getRequestMethod())) {
            exchange.sendResponseHeaders(204, -1);
            return;
        }
        JSONArray arr = new JSONArray();
        CATEGORIES.forEach(arr::put);
        HandlerUtil.sendJson(exchange, 200, arr);
    }
}
