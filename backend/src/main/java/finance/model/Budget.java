package finance.model;

import org.json.JSONObject;

public class Budget {
    private String category;
    private double limitAmount;

    public Budget() {}

    public Budget(String category, double limitAmount) {
        this.category = category;
        this.limitAmount = limitAmount;
    }

    public static Budget fromJSON(JSONObject json) {
        return new Budget(
            json.optString("category", "Other"),
            json.optDouble("limitAmount", 0)
        );
    }

    public JSONObject toJSON() {
        JSONObject obj = new JSONObject();
        obj.put("category", category);
        obj.put("limitAmount", limitAmount);
        return obj;
    }

    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }
    public double getLimitAmount() { return limitAmount; }
    public void setLimitAmount(double limitAmount) { this.limitAmount = limitAmount; }
}
