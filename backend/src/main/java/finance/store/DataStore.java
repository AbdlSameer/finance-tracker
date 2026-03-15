package finance.store;

import finance.model.Budget;
import finance.model.Transaction;
import org.json.JSONArray;
import org.json.JSONObject;

import java.io.*;
import java.nio.file.*;
import java.util.*;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.stream.Collectors;

public class DataStore {
    private static final String DATA_FILE = "data.json";
    private final List<Transaction> transactions = new CopyOnWriteArrayList<>();
    private final Map<String, Budget> budgets = new LinkedHashMap<>();
    private static DataStore instance;

    private DataStore() {
        load();
    }

    public static synchronized DataStore getInstance() {
        if (instance == null) instance = new DataStore();
        return instance;
    }

    // ---------- Transactions ----------

    public List<Transaction> getAllTransactions() {
        return new ArrayList<>(transactions);
    }

    public Optional<Transaction> getTransactionById(String id) {
        return transactions.stream().filter(t -> t.getId().equals(id)).findFirst();
    }

    public Transaction addTransaction(Transaction t) {
        t.setId(UUID.randomUUID().toString());
        transactions.add(t);
        save();
        return t;
    }

    public Optional<Transaction> updateTransaction(String id, Transaction updated) {
        for (int i = 0; i < transactions.size(); i++) {
            if (transactions.get(i).getId().equals(id)) {
                updated.setId(id);
                transactions.set(i, updated);
                save();
                return Optional.of(updated);
            }
        }
        return Optional.empty();
    }

    public boolean deleteTransaction(String id) {
        boolean removed = transactions.removeIf(t -> t.getId().equals(id));
        if (removed) save();
        return removed;
    }

    // ---------- Budgets ----------

    public List<Budget> getAllBudgets() {
        return new ArrayList<>(budgets.values());
    }

    public Budget setBudget(Budget b) {
        budgets.put(b.getCategory(), b);
        save();
        return b;
    }

    public boolean deleteBudget(String category) {
        Budget removed = budgets.remove(category);
        if (removed != null) save();
        return removed != null;
    }

    // ---------- Summary ----------

    public JSONObject getSummary() {
        double income = transactions.stream()
            .filter(t -> "income".equals(t.getType()))
            .mapToDouble(Transaction::getAmount).sum();
        double expenses = transactions.stream()
            .filter(t -> "expense".equals(t.getType()))
            .mapToDouble(Transaction::getAmount).sum();

        // Per-category totals
        Map<String, Double> byCategory = new LinkedHashMap<>();
        for (Transaction t : transactions) {
            if ("expense".equals(t.getType())) {
                byCategory.merge(t.getCategory(), t.getAmount(), Double::sum);
            }
        }

        // Monthly income/expense
        Map<String, double[]> monthly = new TreeMap<>();
        for (Transaction t : transactions) {
            if (t.getDate() != null && t.getDate().length() >= 7) {
                String month = t.getDate().substring(0, 7);
                monthly.computeIfAbsent(month, k -> new double[]{0, 0});
                if ("income".equals(t.getType())) monthly.get(month)[0] += t.getAmount();
                else monthly.get(month)[1] += t.getAmount();
            }
        }

        JSONObject summary = new JSONObject();
        summary.put("income", income);
        summary.put("expenses", expenses);
        summary.put("balance", income - expenses);

        JSONObject catObj = new JSONObject();
        byCategory.forEach(catObj::put);
        summary.put("byCategory", catObj);

        JSONArray monthlyArr = new JSONArray();
        monthly.forEach((month, vals) -> {
            JSONObject mo = new JSONObject();
            mo.put("month", month);
            mo.put("income", vals[0]);
            mo.put("expenses", vals[1]);
            monthlyArr.put(mo);
        });
        summary.put("monthly", monthlyArr);

        // Budgets with spent
        JSONArray budgetArr = new JSONArray();
        budgets.values().forEach(b -> {
            double spent = transactions.stream()
                .filter(t -> "expense".equals(t.getType()) && b.getCategory().equals(t.getCategory()))
                .mapToDouble(Transaction::getAmount).sum();
            JSONObject bo = b.toJSON();
            bo.put("spent", spent);
            budgetArr.put(bo);
        });
        summary.put("budgets", budgetArr);

        return summary;
    }

    // ---------- Persistence ----------

    private synchronized void save() {
        try {
            JSONObject root = new JSONObject();
            JSONArray txArr = new JSONArray();
            transactions.forEach(t -> txArr.put(t.toJSON()));
            root.put("transactions", txArr);

            JSONArray budgetArr = new JSONArray();
            budgets.values().forEach(b -> budgetArr.put(b.toJSON()));
            root.put("budgets", budgetArr);

            Files.writeString(Path.of(DATA_FILE), root.toString(2));
        } catch (IOException e) {
            System.err.println("Failed to save data: " + e.getMessage());
        }
    }

    private void load() {
        try {
            File f = new File(DATA_FILE);
            if (!f.exists()) return;
            String content = Files.readString(f.toPath());
            JSONObject root = new JSONObject(content);

            JSONArray txArr = root.optJSONArray("transactions");
            if (txArr != null) {
                for (int i = 0; i < txArr.length(); i++) {
                    transactions.add(Transaction.fromJSON(txArr.getJSONObject(i)));
                }
            }
            JSONArray budgetArr = root.optJSONArray("budgets");
            if (budgetArr != null) {
                for (int i = 0; i < budgetArr.length(); i++) {
                    Budget b = Budget.fromJSON(budgetArr.getJSONObject(i));
                    budgets.put(b.getCategory(), b);
                }
            }
            System.out.println("Loaded " + transactions.size() + " transactions, " + budgets.size() + " budgets.");
        } catch (Exception e) {
            System.err.println("Failed to load data: " + e.getMessage());
        }
    }
}
