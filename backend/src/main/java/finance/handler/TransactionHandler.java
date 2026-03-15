package finance.handler;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpHandler;
import finance.model.Transaction;
import finance.store.DataStore;
import org.json.JSONArray;
import org.json.JSONObject;

import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

public class TransactionHandler implements HttpHandler {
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
        // /api/transactions or /api/transactions/{id}
        String[] parts = path.split("/");
        String id = parts.length >= 4 ? parts[3] : null;

        try {
            switch (method) {
                case "GET" -> handleGet(exchange, id);
                case "POST" -> handlePost(exchange);
                case "PUT" -> handlePut(exchange, id);
                case "DELETE" -> handleDelete(exchange, id);
                default -> HandlerUtil.sendJson(exchange, 405, new JSONObject().put("error", "Method not allowed"));
            }
        } catch (Exception e) {
            HandlerUtil.sendJson(exchange, 500, new JSONObject().put("error", e.getMessage()));
        }
    }

    private void handleGet(HttpExchange exchange, String id) throws IOException {
        if (id != null && !id.isEmpty()) {
            Optional<Transaction> t = store.getTransactionById(id);
            if (t.isPresent()) HandlerUtil.sendJson(exchange, 200, t.get().toJSON());
            else HandlerUtil.sendJson(exchange, 404, new JSONObject().put("error", "Not found"));
        } else {
            String query = exchange.getRequestURI().getQuery();
            List<Transaction> list = store.getAllTransactions();
            if (query != null) {
                for (String param : query.split("&")) {
                    String[] kv = param.split("=");
                    if (kv.length == 2) {
                        if ("type".equals(kv[0])) list = list.stream().filter(t -> kv[1].equals(t.getType())).collect(Collectors.toList());
                        if ("category".equals(kv[0])) list = list.stream().filter(t -> kv[1].equals(t.getCategory())).collect(Collectors.toList());
                    }
                }
            }
            // Sort by date descending
            list.sort((a, b) -> {
                if (a.getDate() == null) return 1;
                if (b.getDate() == null) return -1;
                return b.getDate().compareTo(a.getDate());
            });
            JSONArray arr = new JSONArray();
            list.forEach(t -> arr.put(t.toJSON()));
            HandlerUtil.sendJson(exchange, 200, arr);
        }
    }

    private void handlePost(HttpExchange exchange) throws IOException {
        String body = new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
        JSONObject json = new JSONObject(body);
        Transaction t = Transaction.fromJSON(json);
        Transaction created = store.addTransaction(t);
        HandlerUtil.sendJson(exchange, 201, created.toJSON());
    }

    private void handlePut(HttpExchange exchange, String id) throws IOException {
        if (id == null || id.isEmpty()) {
            HandlerUtil.sendJson(exchange, 400, new JSONObject().put("error", "Missing id"));
            return;
        }
        String body = new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
        JSONObject json = new JSONObject(body);
        Transaction updated = Transaction.fromJSON(json);
        Optional<Transaction> result = store.updateTransaction(id, updated);
        if (result.isPresent()) HandlerUtil.sendJson(exchange, 200, result.get().toJSON());
        else HandlerUtil.sendJson(exchange, 404, new JSONObject().put("error", "Not found"));
    }

    private void handleDelete(HttpExchange exchange, String id) throws IOException {
        if (id == null || id.isEmpty()) {
            HandlerUtil.sendJson(exchange, 400, new JSONObject().put("error", "Missing id"));
            return;
        }
        boolean deleted = store.deleteTransaction(id);
        if (deleted) HandlerUtil.sendJson(exchange, 200, new JSONObject().put("message", "Deleted"));
        else HandlerUtil.sendJson(exchange, 404, new JSONObject().put("error", "Not found"));
    }
}
