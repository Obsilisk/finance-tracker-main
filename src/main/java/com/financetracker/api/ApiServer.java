package com.financetracker.api;

import com.financetracker.controller.TransactionController;
import com.financetracker.controller.UserController;
import com.financetracker.models.Transaction;
import com.financetracker.models.User;
import com.financetracker.util.DatabaseConnection;
import com.sun.net.httpserver.Headers;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.math.BigDecimal;
import java.net.InetSocketAddress;
import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.sql.Date;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.Executors;

public class ApiServer {
    private final UserController userController = new UserController();
    private final TransactionController transactionController = new TransactionController();

    public static void main(String[] args) throws IOException {
        int port = parsePort(System.getenv("PORT"));
        ApiServer api = new ApiServer();
        HttpServer server = HttpServer.create(new InetSocketAddress(port), 0);

        server.createContext("/api/health", api::handleHealth);
        server.createContext("/api/auth/login", api::handleLogin);
        server.createContext("/api/auth/signup", api::handleSignup);
        server.createContext("/api/transactions", api::handleTransactions);
        server.setExecutor(Executors.newFixedThreadPool(10));
        server.start();

        System.out.println("Finance Tracker API running at http://localhost:" + port + "/api");
    }

    private static int parsePort(String value) {
        if (value == null || value.trim().isEmpty()) {
            return 8080;
        }
        try {
            return Integer.parseInt(value);
        } catch (NumberFormatException e) {
            return 8080;
        }
    }

    private void handleHealth(HttpExchange exchange) throws IOException {
        if (handleOptions(exchange)) {
            return;
        }
        if (!"GET".equals(exchange.getRequestMethod())) {
            sendError(exchange, 405, "Method not allowed.");
            return;
        }

        sendJson(exchange, 200, "{\"status\":\"ok\",\"databaseConnected\":" + DatabaseConnection.testConnection() + "}");
    }

    private void handleLogin(HttpExchange exchange) throws IOException {
        if (handleOptions(exchange)) {
            return;
        }
        if (!"POST".equals(exchange.getRequestMethod())) {
            sendError(exchange, 405, "Method not allowed.");
            return;
        }

        Map<String, String> body = readJsonObject(exchange);
        String username = trimToNull(body.get("username"));
        String password = body.get("password");
        if (username == null || isBlank(password)) {
            sendError(exchange, 400, "Username and password are required.");
            return;
        }

        User user = userController.login(username, password);
        if (user == null) {
            sendError(exchange, 401, "Invalid credentials.");
            return;
        }

        sendJson(exchange, 200, userToJson(user));
    }

    private void handleSignup(HttpExchange exchange) throws IOException {
        if (handleOptions(exchange)) {
            return;
        }
        if (!"POST".equals(exchange.getRequestMethod())) {
            sendError(exchange, 405, "Method not allowed.");
            return;
        }

        Map<String, String> body = readJsonObject(exchange);
        String username = trimToNull(body.get("username"));
        String password = body.get("password");
        if (username == null || isBlank(password)) {
            sendError(exchange, 400, "Username and password are required.");
            return;
        }

        User user = userController.createUserAndReturn(username, password);
        if (user == null) {
            sendError(exchange, 409, "User creation failed. The username may already exist.");
            return;
        }

        sendJson(exchange, 201, userToJson(user));
    }

    private void handleTransactions(HttpExchange exchange) throws IOException {
        if (handleOptions(exchange)) {
            return;
        }

        String method = exchange.getRequestMethod();
        if ("GET".equals(method)) {
            handleTransactionList(exchange);
            return;
        }
        if ("POST".equals(method)) {
            handleTransactionCreate(exchange);
            return;
        }
        if ("DELETE".equals(method)) {
            handleTransactionDelete(exchange);
            return;
        }

        sendError(exchange, 405, "Method not allowed.");
    }

    private void handleTransactionList(HttpExchange exchange) throws IOException {
        Integer userId = getIntQueryParam(exchange.getRequestURI(), "userId");
        if (userId == null) {
            sendError(exchange, 400, "userId query parameter is required.");
            return;
        }

        List<Transaction> transactions = transactionController.getTransactions(userId);
        sendJson(exchange, 200, transactionsToJson(transactions));
    }

    private void handleTransactionCreate(HttpExchange exchange) throws IOException {
        Map<String, String> body = readJsonObject(exchange);
        String validationError = validateTransactionRequest(body);
        if (validationError != null) {
            sendError(exchange, 400, validationError);
            return;
        }

        Transaction created = transactionController.createTransaction(new Transaction(
                parseInt(body.get("userId")),
                body.get("type"),
                body.get("category").trim(),
                new BigDecimal(body.get("amount")),
                cleanDescription(body.get("description")),
                Date.valueOf(LocalDate.parse(body.get("date")))
        ));

        if (created == null) {
            sendError(exchange, 500, "Could not create transaction.");
            return;
        }

        sendJson(exchange, 201, transactionToJson(created));
    }

    private void handleTransactionDelete(HttpExchange exchange) throws IOException {
        Integer userId = getIntQueryParam(exchange.getRequestURI(), "userId");
        Integer transactionId = getTransactionId(exchange.getRequestURI().getPath());

        if (userId == null || transactionId == null) {
            sendError(exchange, 400, "Transaction id and userId are required.");
            return;
        }

        if (!transactionController.deleteTransaction(transactionId, userId)) {
            sendError(exchange, 404, "Transaction not found.");
            return;
        }

        sendJson(exchange, 200, "{\"message\":\"Transaction deleted.\"}");
    }

    private String validateTransactionRequest(Map<String, String> body) {
        if (body == null || body.isEmpty()) {
            return "Request body is required.";
        }
        if (parseInt(body.get("userId")) <= 0) {
            return "Valid userId is required.";
        }
        if (!"Income".equals(body.get("type")) && !"Expense".equals(body.get("type"))) {
            return "Type must be Income or Expense.";
        }
        if (isBlank(body.get("category"))) {
            return "Category is required.";
        }
        try {
            BigDecimal amount = new BigDecimal(body.getOrDefault("amount", ""));
            if (amount.compareTo(BigDecimal.ZERO) <= 0) {
                return "Amount must be greater than 0.";
            }
        } catch (NumberFormatException e) {
            return "Amount must be greater than 0.";
        }
        if (isBlank(body.get("date"))) {
            return "Date is required.";
        }
        try {
            LocalDate.parse(body.get("date"));
        } catch (DateTimeParseException e) {
            return "Date must use YYYY-MM-DD format.";
        }
        return null;
    }

    private boolean handleOptions(HttpExchange exchange) throws IOException {
        addCorsHeaders(exchange);
        if ("OPTIONS".equals(exchange.getRequestMethod())) {
            exchange.sendResponseHeaders(204, -1);
            exchange.close();
            return true;
        }
        return false;
    }

    private Map<String, String> readJsonObject(HttpExchange exchange) throws IOException {
        String body = readBody(exchange).trim();
        Map<String, String> values = new HashMap<>();
        if (body.length() < 2 || body.charAt(0) != '{' || body.charAt(body.length() - 1) != '}') {
            return values;
        }

        int index = 1;
        while (index < body.length() - 1) {
            index = skipWhitespaceAndCommas(body, index);
            if (index >= body.length() - 1) {
                break;
            }
            ParsedValue key = parseJsonString(body, index);
            if (key == null) {
                return values;
            }
            index = skipWhitespace(body, key.nextIndex);
            if (index >= body.length() || body.charAt(index) != ':') {
                return values;
            }
            index = skipWhitespace(body, index + 1);

            ParsedValue value;
            if (index < body.length() && body.charAt(index) == '"') {
                value = parseJsonString(body, index);
            } else {
                value = parseJsonToken(body, index);
            }
            if (value == null) {
                return values;
            }
            values.put(key.value, "null".equals(value.value) ? null : value.value);
            index = value.nextIndex;
        }

        return values;
    }

    private ParsedValue parseJsonString(String body, int start) {
        if (start >= body.length() || body.charAt(start) != '"') {
            return null;
        }

        StringBuilder value = new StringBuilder();
        for (int index = start + 1; index < body.length(); index++) {
            char current = body.charAt(index);
            if (current == '"') {
                return new ParsedValue(value.toString(), index + 1);
            }
            if (current == '\\' && index + 1 < body.length()) {
                index++;
                char escaped = body.charAt(index);
                switch (escaped) {
                    case '"':
                    case '\\':
                    case '/':
                        value.append(escaped);
                        break;
                    case 'b':
                        value.append('\b');
                        break;
                    case 'f':
                        value.append('\f');
                        break;
                    case 'n':
                        value.append('\n');
                        break;
                    case 'r':
                        value.append('\r');
                        break;
                    case 't':
                        value.append('\t');
                        break;
                    default:
                        value.append(escaped);
                        break;
                }
            } else {
                value.append(current);
            }
        }
        return null;
    }

    private ParsedValue parseJsonToken(String body, int start) {
        int index = start;
        while (index < body.length() && body.charAt(index) != ',' && body.charAt(index) != '}') {
            index++;
        }
        return new ParsedValue(body.substring(start, index).trim(), index);
    }

    private int skipWhitespaceAndCommas(String value, int start) {
        int index = start;
        while (index < value.length()) {
            char current = value.charAt(index);
            if (!Character.isWhitespace(current) && current != ',') {
                break;
            }
            index++;
        }
        return index;
    }

    private int skipWhitespace(String value, int start) {
        int index = start;
        while (index < value.length() && Character.isWhitespace(value.charAt(index))) {
            index++;
        }
        return index;
    }

    private String readBody(HttpExchange exchange) throws IOException {
        try (InputStream stream = exchange.getRequestBody()) {
            return new String(stream.readAllBytes(), StandardCharsets.UTF_8);
        }
    }

    private void sendJson(HttpExchange exchange, int statusCode, String json) throws IOException {
        addCorsHeaders(exchange);
        byte[] bytes = json.getBytes(StandardCharsets.UTF_8);
        Headers headers = exchange.getResponseHeaders();
        headers.set("Content-Type", "application/json; charset=utf-8");
        exchange.sendResponseHeaders(statusCode, bytes.length);
        try (OutputStream stream = exchange.getResponseBody()) {
            stream.write(bytes);
        }
    }

    private void sendError(HttpExchange exchange, int statusCode, String message) throws IOException {
        sendJson(exchange, statusCode, "{\"error\":\"" + escapeJson(message) + "\"}");
    }

    private void addCorsHeaders(HttpExchange exchange) {
        String origin = System.getenv("CORS_ORIGIN");
        if (origin == null || origin.trim().isEmpty()) {
            origin = "*";
        }

        Headers headers = exchange.getResponseHeaders();
        headers.set("Access-Control-Allow-Origin", origin);
        headers.set("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS");
        headers.set("Access-Control-Allow-Headers", "Content-Type");
    }

    private Integer getIntQueryParam(URI uri, String key) {
        Map<String, String> params = parseQuery(uri.getRawQuery());
        return parseNullableInt(params.get(key));
    }

    private Map<String, String> parseQuery(String query) {
        Map<String, String> params = new HashMap<>();
        if (query == null || query.isEmpty()) {
            return params;
        }

        for (String pair : query.split("&")) {
            String[] parts = pair.split("=", 2);
            if (parts.length == 2) {
                params.put(decode(parts[0]), decode(parts[1]));
            }
        }
        return params;
    }

    private String decode(String value) {
        return URLDecoder.decode(value, StandardCharsets.UTF_8);
    }

    private Integer getTransactionId(String path) {
        String prefix = "/api/transactions/";
        if (!path.startsWith(prefix)) {
            return null;
        }

        return parseNullableInt(path.substring(prefix.length()));
    }

    private int parseInt(String value) {
        Integer parsed = parseNullableInt(value);
        return parsed == null ? -1 : parsed;
    }

    private Integer parseNullableInt(String value) {
        if (value == null) {
            return null;
        }
        try {
            return Integer.parseInt(value);
        } catch (NumberFormatException e) {
            return null;
        }
    }

    private String userToJson(User user) {
        return "{\"id\":" + user.getId() + ",\"username\":\"" + escapeJson(user.getUsername()) + "\"}";
    }

    private String transactionsToJson(List<Transaction> transactions) {
        StringBuilder json = new StringBuilder("[");
        for (int index = 0; index < transactions.size(); index++) {
            if (index > 0) {
                json.append(',');
            }
            json.append(transactionToJson(transactions.get(index)));
        }
        json.append(']');
        return json.toString();
    }

    private String transactionToJson(Transaction transaction) {
        return "{"
                + "\"id\":" + transaction.getId()
                + ",\"userId\":" + transaction.getUserId()
                + ",\"type\":\"" + escapeJson(transaction.getType()) + "\""
                + ",\"category\":\"" + escapeJson(transaction.getCategory()) + "\""
                + ",\"amount\":" + transaction.getAmount()
                + ",\"description\":\"" + escapeJson(transaction.getDescription()) + "\""
                + ",\"date\":\"" + escapeJson(transaction.getDate().toString()) + "\""
                + "}";
    }

    private String escapeJson(String value) {
        if (value == null) {
            return "";
        }

        StringBuilder escaped = new StringBuilder();
        for (int index = 0; index < value.length(); index++) {
            char current = value.charAt(index);
            switch (current) {
                case '"':
                    escaped.append("\\\"");
                    break;
                case '\\':
                    escaped.append("\\\\");
                    break;
                case '\b':
                    escaped.append("\\b");
                    break;
                case '\f':
                    escaped.append("\\f");
                    break;
                case '\n':
                    escaped.append("\\n");
                    break;
                case '\r':
                    escaped.append("\\r");
                    break;
                case '\t':
                    escaped.append("\\t");
                    break;
                default:
                    if (current < 0x20) {
                        escaped.append(String.format("\\u%04x", (int) current));
                    } else {
                        escaped.append(current);
                    }
                    break;
            }
        }
        return escaped.toString();
    }

    private boolean isBlank(String value) {
        return value == null || value.trim().isEmpty();
    }

    private String trimToNull(String value) {
        if (value == null || value.trim().isEmpty()) {
            return null;
        }
        return value.trim();
    }

    private String cleanDescription(String value) {
        return value == null ? "" : value.trim();
    }

    private static class ParsedValue {
        String value;
        int nextIndex;

        ParsedValue(String value, int nextIndex) {
            this.value = value;
            this.nextIndex = nextIndex;
        }
    }
}
