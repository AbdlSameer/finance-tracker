package finance.model;

import org.json.JSONObject;

public class Transaction {
    private String id;
    private double amount;
    private String type; // "income" or "expense"
    private String category;
    private String description;
    private String date; // ISO format: YYYY-MM-DD

    public Transaction() {}

    public Transaction(String id, double amount, String type, String category, String description, String date) {
        this.id = id;
        this.amount = amount;
        this.type = type;
        this.category = category;
        this.description = description;
        this.date = date;
    }

    public static Transaction fromJSON(JSONObject json) {
        return new Transaction(
            json.optString("id", ""),
            json.optDouble("amount", 0),
            json.optString("type", "expense"),
            json.optString("category", "Other"),
            json.optString("description", ""),
            json.optString("date", "")
        );
    }

    public JSONObject toJSON() {
        JSONObject obj = new JSONObject();
        obj.put("id", id);
        obj.put("amount", amount);
        obj.put("type", type);
        obj.put("category", category);
        obj.put("description", description);
        obj.put("date", date);
        return obj;
    }

    // Getters and setters
    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public double getAmount() { return amount; }
    public void setAmount(double amount) { this.amount = amount; }
    public String getType() { return type; }
    public void setType(String type) { this.type = type; }
    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getDate() { return date; }
    public void setDate(String date) { this.date = date; }
}
