package finance;

import com.sun.net.httpserver.HttpServer;
import finance.handler.*;

import java.io.IOException;
import java.net.InetSocketAddress;
import java.util.concurrent.Executors;

public class Server {

    public static void main(String[] args) throws IOException {
        int port = 8080;
        HttpServer server = HttpServer.create(new InetSocketAddress(port), 0);

        server.createContext("/api/transactions", new TransactionHandler());
        server.createContext("/api/categories", new CategoryHandler());
        server.createContext("/api/budgets", new BudgetHandler());
        server.createContext("/api/summary", new SummaryHandler());

        server.setExecutor(Executors.newFixedThreadPool(10));
        server.start();

        System.out.println("╔══════════════════════════════════════╗");
        System.out.println("║  Finance Tracker Server Started!     ║");
        System.out.println("║  http://localhost:" + port + "/api/summary  ║");
        System.out.println("╚══════════════════════════════════════╝");
    }
}
