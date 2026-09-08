package com.careerconnect.server;

import com.careerconnect.config.DBConnection;
import com.careerconnect.dao.*;
import com.careerconnect.model.Connection;
import com.careerconnect.model.Comment;
import com.careerconnect.model.Job;
import com.careerconnect.model.Message;
import com.careerconnect.model.Post;
import com.careerconnect.model.Profile;
import com.careerconnect.model.Skill;
import com.careerconnect.model.User;
import com.careerconnect.util.JsonUtil;
import com.sun.net.httpserver.Headers;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpHandler;
import com.sun.net.httpserver.HttpServer;

import java.io.*;
import java.net.InetSocketAddress;
import java.net.URLDecoder;
import java.nio.file.Files;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.Executors;

/**
 * EmbeddedServer - Standalone High-Performance Web Server for CareerConnect.
 * Runs instantly on any JVM without requiring external servlet containers.
 */
public class EmbeddedServer {

    private static final int DEFAULT_PORT = 8080;
    private static final Map<String, Integer> sessions = new ConcurrentHashMap<>();
    private static File webappDir;

    private static final UserDAO userDAO = new UserDAO();
    private static final ProfileDAO profileDAO = new ProfileDAO();
    private static final SkillDAO skillDAO = new SkillDAO();
    private static final ConnectionDAO connectionDAO = new ConnectionDAO();
    private static final PostDAO postDAO = new PostDAO();
    private static final MessageDAO messageDAO = new MessageDAO();
    private static final JobDAO jobDAO = new JobDAO();

    public static void main(String[] args) {
        int port = DEFAULT_PORT;
        if (args.length > 0) {
            try {
                port = Integer.parseInt(args[0]);
            } catch (Exception ignored) {}
        }

        // Determine webapp root
        webappDir = new File("src/main/webapp");
        if (!webappDir.exists()) {
            webappDir = new File("webapp");
        }
        if (!webappDir.exists()) {
            webappDir = new File(".");
        }

        // Ensure upload folders exist
        new File(webappDir, "images").mkdirs();
        new File(webappDir, "files").mkdirs();
        new File(webappDir, "chat_images").mkdirs();

        try {
            // Test DB Connection
            System.out.println("==================================================");
            System.out.println("   Starting CareerConnect Networking Application  ");
            System.out.println("==================================================");
            System.out.println("[Server] Connecting to database...");
            java.sql.Connection testCon = DBConnection.getConnection();
            if (testCon != null) {
                System.out.println("[Server] Database connected successfully! (Engine: " + (DBConnection.isUsingOracle() ? "Oracle Database" : "Fallback Engine") + ")");
                testCon.close();
            } else {
                System.err.println("[Server] Database connection could not be established.");
            }

            HttpServer server = HttpServer.create(new InetSocketAddress(port), 0);
            server.createContext("/", new AppHandler());
            server.setExecutor(Executors.newFixedThreadPool(20));
            server.start();

            System.out.println("[Server] CareerConnect server is LIVE at:");
            System.out.println("   >>> http://localhost:" + port + " <<<");
            System.out.println("   >>> http://localhost:" + port + "/login.html <<<");
            System.out.println("   >>> http://localhost:" + port + "/feed.html <<<");
            System.out.println("==================================================");
            System.out.println("Press Ctrl+C to stop.");
        } catch (Exception e) {
            System.err.println("[Server] Failed to start server: " + e.getMessage());
            e.printStackTrace();
        }
    }

    static class AppHandler implements HttpHandler {
        @Override
        public void handle(HttpExchange exchange) throws IOException {
            try {
                String rawPath = exchange.getRequestURI().getPath();
                String method = exchange.getRequestMethod().toUpperCase();
                String query = exchange.getRequestURI().getRawQuery();

                // Clean session ID from Cookie
                String sessionId = getSessionId(exchange);
                Integer currentUserId = sessionId != null ? sessions.get(sessionId) : null;

                // 1. API Endpoints
                if (rawPath.startsWith("/api/")) {
                    handleApi(exchange, rawPath, method, query, currentUserId, sessionId);
                    return;
                }

                // 2. Legacy / Form Actions
                if (rawPath.endsWith("Servlet") || rawPath.contains("Servlet")) {
                    handleLegacyServlet(exchange, rawPath, method, query, currentUserId);
                    return;
                }

                // 3. Static Files (HTML, CSS, JS, Images, Uploads)
                handleStaticFile(exchange, rawPath);
            } catch (Exception e) {
                e.printStackTrace();
                sendResponse(exchange, 500, "text/plain", "Server Error: " + e.getMessage());
            }
        }

        private void handleApi(HttpExchange ex, String path, String method, String query, Integer userId, String sessionId) throws IOException {
            Map<String, String> queryParams = parseQuery(query);

            // Auth APIs
            if (path.equals("/api/auth/login") && "POST".equals(method)) {
                Map<String, String> form = parseFormData(ex);
                String email = form.get("email");
                String password = form.get("password");
                User u = userDAO.authenticate(email, password);
                if (u != null) {
                    String newSessionId = UUID.randomUUID().toString();
                    sessions.put(newSessionId, u.getUserId());
                    setCookie(ex, "CC_SESSION=" + newSessionId + "; Path=/; HttpOnly");
                    sendJson(ex, 200, "{\"success\":true,\"message\":\"Login successful\",\"user\":" + u.toJson() + ",\"redirect\":\"feed.html\"}");
                } else {
                    sendJson(ex, 401, JsonUtil.error("Invalid email or password."));
                }
                return;
            }

            if (path.equals("/api/auth/register") && "POST".equals(method)) {
                Map<String, String> form = parseFormData(ex);
                String name = form.get("name");
                String email = form.get("email");
                String password = form.get("password");
                String headline = form.get("headline");

                if (name == null || email == null || password == null || name.trim().isEmpty() || email.trim().isEmpty() || password.trim().isEmpty()) {
                    sendJson(ex, 400, JsonUtil.error("Please fill in all required fields."));
                    return;
                }

                int newId = userDAO.register(name, email, password, headline);
                if (newId > 0) {
                    String newSessionId = UUID.randomUUID().toString();
                    sessions.put(newSessionId, newId);
                    setCookie(ex, "CC_SESSION=" + newSessionId + "; Path=/; HttpOnly");
                    sendJson(ex, 200, "{\"success\":true,\"message\":\"Registration successful!\",\"redirect\":\"feed.html\"}");
                } else {
                    sendJson(ex, 400, JsonUtil.error("Email may already be registered."));
                }
                return;
            }

            if (path.equals("/api/auth/logout")) {
                if (sessionId != null) sessions.remove(sessionId);
                setCookie(ex, "CC_SESSION=; Path=/; Max-Age=0");
                sendJson(ex, 200, JsonUtil.success("Logged out"));
                return;
            }

            if (path.equals("/api/auth/current-user")) {
                if (userId != null) {
                    User u = userDAO.findById(userId);
                    if (u != null) {
                        sendJson(ex, 200, "{\"success\":true,\"user\":" + u.toJson() + "}");
                        return;
                    }
                }
                sendJson(ex, 401, JsonUtil.error("Unauthorized"));
                return;
            }

            // Authentication Guard for remaining APIs
            if (userId == null) {
                sendJson(ex, 401, JsonUtil.error("Unauthorized"));
                return;
            }

            // Feed APIs
            if (path.equals("/api/feed") && "GET".equals(method)) {
                String targetU = queryParams.get("userId");
                List<Post> posts = targetU != null ? postDAO.getPostsByUserId(Integer.parseInt(targetU), userId) : postDAO.getFeedPosts(userId);
                StringBuilder sb = new StringBuilder("{\"success\":true,\"posts\":[");
                for (int i = 0; i < posts.size(); i++) {
                    sb.append(posts.get(i).toJson());
                    if (i < posts.size() - 1) sb.append(",");
                }
                sb.append("]}");
                sendJson(ex, 200, sb.toString());
                return;
            }

            if (path.equals("/api/feed/create") && "POST".equals(method)) {
                String contentType = ex.getRequestHeaders().getFirst("Content-Type");
                String content = null;
                String image = null;
                String file = null;
                if (contentType != null && contentType.contains("multipart/form-data")) {
                    Map<String, Object> multi = parseMultipart(ex);
                    content = (String) multi.get("content");
                    image = (String) multi.get("_saved_image");
                    file = (String) multi.get("_saved_file");
                } else {
                    Map<String, String> form = parseFormData(ex);
                    content = form.get("content");
                    image = form.get("image");
                    file = form.get("fileUrl");
                }

                if (content == null || content.trim().isEmpty()) {
                    sendJson(ex, 400, JsonUtil.error("Post content cannot be empty"));
                    return;
                }
                boolean ok = postDAO.createPost(userId, content.trim(), image, file);
                sendJson(ex, 200, ok ? JsonUtil.success("Post published!") : JsonUtil.error("Failed to publish"));
                return;
            }

            if (path.equals("/api/posts/like") && "POST".equals(method)) {
                Map<String, String> form = parseFormData(ex);
                int postId = Integer.parseInt(form.get("postId"));
                boolean liked = postDAO.toggleLike(postId, userId);
                sendJson(ex, 200, "{\"success\":true,\"liked\":" + liked + "}");
                return;
            }

            if (path.equals("/api/posts/comment") && "POST".equals(method)) {
                Map<String, String> form = parseFormData(ex);
                int postId = Integer.parseInt(form.get("postId"));
                String ctext = form.get("commentText");
                boolean ok = postDAO.addComment(postId, userId, ctext);
                sendJson(ex, 200, ok ? JsonUtil.success("Comment added") : JsonUtil.error("Failed"));
                return;
            }

            if (path.equals("/api/posts/share") && "POST".equals(method)) {
                Map<String, String> form = parseFormData(ex);
                int postId = Integer.parseInt(form.get("postId"));
                String commentary = form.get("commentary");
                boolean ok = postDAO.sharePost(userId, postId, commentary);
                sendJson(ex, 200, ok ? JsonUtil.success("Post shared to your feed successfully!") : JsonUtil.error("Failed to share post"));
                return;
            }

            // Profile APIs
            if (path.startsWith("/api/profile") && "GET".equals(method)) {
                int target = userId;
                if (queryParams.containsKey("userId")) target = Integer.parseInt(queryParams.get("userId"));
                Profile p = profileDAO.getProfileByUserId(target);
                if (p != null) {
                    sendJson(ex, 200, "{\"success\":true,\"profile\":" + p.toJson() + ",\"isSelf\":" + (target == userId) + "}");
                } else {
                    sendJson(ex, 404, JsonUtil.error("Profile not found"));
                }
                return;
            }

            if (path.equals("/api/profile/update") && "POST".equals(method)) {
                Map<String, String> form = parseFormData(ex);
                String name = form.get("name");
                String headline = form.get("headline");
                String bio = form.get("bio");
                String location = form.get("location");
                String company = form.get("company");
                String education = form.get("education");
                String phone = form.get("phone");
                String website = form.get("website");
                boolean ok = profileDAO.updateProfile(userId, name, headline, bio, location, company, education, phone, website);
                sendJson(ex, 200, ok ? JsonUtil.success("Profile updated") : JsonUtil.error("Failed"));
                return;
            }

            if (path.equals("/api/profile/location") && "POST".equals(method)) {
                Map<String, String> form = parseFormData(ex);
                String location = form.get("location");
                if (location != null && !location.trim().isEmpty()) {
                    boolean ok = profileDAO.updateLocation(userId, location.trim());
                    sendJson(ex, 200, ok ? JsonUtil.success("Location updated successfully") : JsonUtil.error("Failed to update location"));
                } else {
                    sendJson(ex, 400, JsonUtil.error("Location is required"));
                }
                return;
            }

            if (path.equals("/api/profile/avatar") && "POST".equals(method)) {
                Map<String, Object> multi = parseMultipart(ex);
                String image = (String) multi.get("_saved_image");
                if (image != null) {
                    profileDAO.updateAvatar(userId, image);
                    sendJson(ex, 200, "{\"success\":true,\"imageUrl\":\"images/" + image + "\"}");
                } else {
                    sendJson(ex, 400, JsonUtil.error("No image uploaded"));
                }
                return;
            }

            // Network APIs
            if (path.equals("/api/network/recommendations")) {
                List<User> recs = userDAO.getRecommendations(userId, 15);
                StringBuilder sb = new StringBuilder("{\"success\":true,\"recommendations\":[");
                for (int i = 0; i < recs.size(); i++) {
                    sb.append(recs.get(i).toJson());
                    if (i < recs.size() - 1) sb.append(",");
                }
                sb.append("]}");
                sendJson(ex, 200, sb.toString());
                return;
            }

            if (path.equals("/api/network/invitations")) {
                List<Connection> invs = connectionDAO.getPendingInvitations(userId);
                StringBuilder sb = new StringBuilder("{\"success\":true,\"invitations\":[");
                for (int i = 0; i < invs.size(); i++) {
                    sb.append(invs.get(i).toJson());
                    if (i < invs.size() - 1) sb.append(",");
                }
                sb.append("]}");
                sendJson(ex, 200, sb.toString());
                return;
            }

            if (path.equals("/api/network/connections")) {
                List<Connection> conns = connectionDAO.getAcceptedConnections(userId);
                StringBuilder sb = new StringBuilder("{\"success\":true,\"connections\":[");
                for (int i = 0; i < conns.size(); i++) {
                    sb.append(conns.get(i).toJson());
                    if (i < conns.size() - 1) sb.append(",");
                }
                sb.append("]}");
                sendJson(ex, 200, sb.toString());
                return;
            }

            if (path.equals("/api/network/status")) {
                int targetId = Integer.parseInt(queryParams.get("userId"));
                String status = connectionDAO.getConnectionStatus(userId, targetId);
                sendJson(ex, 200, "{\"success\":true,\"status\":\"" + status + "\"}");
                return;
            }

            if (path.equals("/api/network/connect") && "POST".equals(method)) {
                Map<String, String> form = parseFormData(ex);
                int targetId = Integer.parseInt(form.get("userId"));
                boolean ok = connectionDAO.sendRequest(userId, targetId);
                sendJson(ex, 200, ok ? JsonUtil.success("Request sent") : JsonUtil.error("Failed"));
                return;
            }

            if (path.equals("/api/network/accept") && "POST".equals(method)) {
                Map<String, String> form = parseFormData(ex);
                int cid = Integer.parseInt(form.get("connectionId"));
                boolean ok = connectionDAO.acceptRequest(cid, userId);
                sendJson(ex, 200, ok ? JsonUtil.success("Accepted") : JsonUtil.error("Failed"));
                return;
            }

            if (path.equals("/api/network/reject") && "POST".equals(method)) {
                Map<String, String> form = parseFormData(ex);
                int cid = Integer.parseInt(form.get("connectionId"));
                boolean ok = connectionDAO.rejectOrWithdraw(cid, userId);
                sendJson(ex, 200, ok ? JsonUtil.success("Removed") : JsonUtil.error("Failed"));
                return;
            }

            // Message APIs
            if (path.equals("/api/messages/thread")) {
                int otherId = Integer.parseInt(queryParams.get("receiverId"));
                List<Message> msgs = messageDAO.getChatThread(userId, otherId);
                User receiver = userDAO.findById(otherId);
                StringBuilder sb = new StringBuilder("{\"success\":true,\"receiver\":" + (receiver != null ? receiver.toJson() : "null") + ",\"messages\":[");
                for (int i = 0; i < msgs.size(); i++) {
                    sb.append(msgs.get(i).toJson());
                    if (i < msgs.size() - 1) sb.append(",");
                }
                sb.append("]}");
                sendJson(ex, 200, sb.toString());
                return;
            }

            if (path.equals("/api/messages/send") && "POST".equals(method)) {
                String contentType = ex.getRequestHeaders().getFirst("Content-Type");
                int receiverId = 0;
                String content = "";
                String photo = null;
                if (contentType != null && contentType.contains("multipart/form-data")) {
                    Map<String, Object> multi = parseMultipart(ex);
                    String recStr = (String) multi.get("receiverId");
                    if (recStr != null) receiverId = Integer.parseInt(recStr);
                    content = (String) multi.get("content");
                    photo = (String) multi.get("_saved_chat_image");
                } else {
                    Map<String, String> form = parseFormData(ex);
                    String recStr = form.get("receiverId");
                    if (recStr != null) receiverId = Integer.parseInt(recStr);
                    content = form.get("content");
                    photo = form.get("photo");
                }
                if (receiverId <= 0) {
                    sendJson(ex, 400, JsonUtil.error("Receiver is required"));
                    return;
                }
                boolean ok = messageDAO.sendMessage(userId, receiverId, content != null ? content : "", photo);
                sendJson(ex, 200, ok ? JsonUtil.success("Message sent") : JsonUtil.error("Failed to send"));
                return;
            }

            // Skills APIs
            if (path.equals("/api/skills/add") && "POST".equals(method)) {
                Map<String, String> form = parseFormData(ex);
                String skillName = form.get("skill");
                if (skillName == null) skillName = form.get("skillName");
                boolean ok = skillDAO.addSkillToUser(userId, skillName);
                sendJson(ex, 200, ok ? JsonUtil.success("Skill added") : JsonUtil.error("Failed"));
                return;
            }

            if (path.equals("/api/skills/delete") && "POST".equals(method)) {
                Map<String, String> form = parseFormData(ex);
                int skillId = Integer.parseInt(form.get("skillId"));
                boolean ok = skillDAO.deleteSkillFromUser(userId, skillId);
                sendJson(ex, 200, ok ? JsonUtil.success("Skill deleted") : JsonUtil.error("Failed"));
                return;
            }

            // Jobs APIs
            if (path.equals("/api/jobs") && "GET".equals(method)) {
                List<Job> jobs = jobDAO.getAllJobs(userId);
                StringBuilder sb = new StringBuilder("{\"success\":true,\"jobs\":[");
                for (int i = 0; i < jobs.size(); i++) {
                    sb.append(jobs.get(i).toJson());
                    if (i < jobs.size() - 1) sb.append(",");
                }
                sb.append("]}");
                sendJson(ex, 200, sb.toString());
                return;
            }

            if (path.equals("/api/jobs/create") && "POST".equals(method)) {
                Map<String, String> form = parseFormData(ex);
                boolean ok = jobDAO.createJob(userId, form.get("title"), form.get("company"), form.get("location"), form.get("jobType"), form.get("salaryRange"), form.get("description"));
                sendJson(ex, 200, ok ? JsonUtil.success("Job posted") : JsonUtil.error("Failed"));
                return;
            }

            if (path.equals("/api/jobs/apply") && "POST".equals(method)) {
                Map<String, String> form = parseFormData(ex);
                int jobId = Integer.parseInt(form.get("jobId"));
                boolean ok = jobDAO.applyJob(jobId, userId, form.get("note"));
                sendJson(ex, 200, ok ? JsonUtil.success("Applied") : JsonUtil.error("Failed"));
                return;
            }

            // Search API
            if (path.equals("/api/search")) {
                String q = queryParams.get("q");
                List<User> list = userDAO.searchUsers(q, userId);
                StringBuilder sb = new StringBuilder("{\"success\":true,\"query\":\"" + JsonUtil.escape(q) + "\",\"users\":[");
                for (int i = 0; i < list.size(); i++) {
                    sb.append(list.get(i).toJson());
                    if (i < list.size() - 1) sb.append(",");
                }
                sb.append("]}");
                sendJson(ex, 200, sb.toString());
                return;
            }

            sendJson(ex, 404, JsonUtil.error("API endpoint not found"));
        }

        private void handleLegacyServlet(HttpExchange ex, String path, String method, String query, Integer userId) throws IOException {
            if (path.contains("LoginServlet")) {
                Map<String, String> form = parseFormData(ex);
                User u = userDAO.authenticate(form.get("email"), form.get("password"));
                if (u != null) {
                    String newSessionId = UUID.randomUUID().toString();
                    sessions.put(newSessionId, u.getUserId());
                    setCookie(ex, "CC_SESSION=" + newSessionId + "; Path=/; HttpOnly");
                    redirect(ex, "feed.html");
                } else {
                    sendResponse(ex, 200, "text/html", "<script>alert('Invalid Credentials'); window.location='login.html';</script>");
                }
                return;
            }
            if (path.contains("LogoutServlet")) {
                String sid = getSessionId(ex);
                if (sid != null) sessions.remove(sid);
                setCookie(ex, "CC_SESSION=; Path=/; Max-Age=0");
                redirect(ex, "login.html");
                return;
            }
            if (path.contains("RegisterServlet")) {
                Map<String, String> form = parseFormData(ex);
                int id = userDAO.register(form.get("name"), form.get("email"), form.get("password"), form.get("headline"));
                if (id > 0) {
                    String newSessionId = UUID.randomUUID().toString();
                    sessions.put(newSessionId, id);
                    setCookie(ex, "CC_SESSION=" + newSessionId + "; Path=/; HttpOnly");
                    redirect(ex, "feed.html");
                } else {
                    sendResponse(ex, 200, "text/html", "<script>alert('Registration Failed.'); history.back();</script>");
                }
                return;
            }
            if (path.contains("ViewFeedServlet") || path.contains("DashboardServlet")) {
                redirect(ex, "feed.html");
                return;
            }
            if (path.contains("ViewUserProfileServlet")) {
                Map<String, String> q = parseQuery(query);
                redirect(ex, "user_profile.html?userId=" + q.get("userId"));
                return;
            }
            if (path.contains("ViewConnectionsServlet") || path.contains("FindPeopleServlet") || path.contains("ViewRequestsServlet")) {
                redirect(ex, "network.html");
                return;
            }
            if (path.contains("ChatServlet") || path.contains("ViewMessagesServlet") || path.contains("MessageUserServlet")) {
                Map<String, String> q = parseQuery(query);
                redirect(ex, "messages.html" + (q.containsKey("receiverId") ? "?receiverId=" + q.get("receiverId") : ""));
                return;
            }
            redirect(ex, "feed.html");
        }

        private void handleStaticFile(HttpExchange ex, String path) throws IOException {
            if (path.equals("/") || path.isEmpty()) {
                path = "/index.html";
            }
            File file = new File(webappDir, path.substring(1));
            if (!file.exists() || file.isDirectory()) {
                file = new File(webappDir, path.substring(1) + ".html");
            }
            if (file.exists() && !file.isDirectory()) {
                String mime = getMimeType(file.getName());
                byte[] bytes = Files.readAllBytes(file.toPath());
                sendResponse(ex, 200, mime, bytes);
            } else {
                sendResponse(ex, 404, "text/html", "<h2>404 Not Found</h2><p>Resource " + path + " not found.</p>");
            }
        }

        private String getSessionId(HttpExchange ex) {
            Headers headers = ex.getRequestHeaders();
            List<String> cookies = headers.get("Cookie");
            if (cookies != null) {
                for (String c : cookies) {
                    for (String pair : c.split(";")) {
                        String[] kv = pair.trim().split("=");
                        if (kv.length == 2 && kv[0].equals("CC_SESSION")) {
                            return kv[1];
                        }
                    }
                }
            }
            return null;
        }

        private void setCookie(HttpExchange ex, String cookie) {
            ex.getResponseHeaders().add("Set-Cookie", cookie);
        }

        private void redirect(HttpExchange ex, String location) throws IOException {
            ex.getResponseHeaders().set("Location", location);
            ex.sendResponseHeaders(302, -1);
            ex.close();
        }

        private void sendJson(HttpExchange ex, int code, String json) throws IOException {
            sendResponse(ex, code, "application/json; charset=UTF-8", json.getBytes("UTF-8"));
        }

        private void sendResponse(HttpExchange ex, int code, String contentType, String body) throws IOException {
            sendResponse(ex, code, contentType, body.getBytes("UTF-8"));
        }

        private void sendResponse(HttpExchange ex, int code, String contentType, byte[] bytes) throws IOException {
            ex.getResponseHeaders().set("Content-Type", contentType);
            ex.sendResponseHeaders(code, bytes != null && bytes.length > 0 ? bytes.length : -1);
            if (bytes != null && bytes.length > 0) {
                try (OutputStream os = ex.getResponseBody()) {
                    os.write(bytes);
                    os.flush();
                }
            }
            ex.close();
        }

        private Map<String, String> parseQuery(String query) {
            Map<String, String> map = new HashMap<>();
            if (query != null) {
                for (String param : query.split("&")) {
                    String[] pair = param.split("=");
                    if (pair.length == 2) {
                        try {
                            map.put(URLDecoder.decode(pair[0], "UTF-8"), URLDecoder.decode(pair[1], "UTF-8"));
                        } catch (Exception ignored) {}
                    }
                }
            }
            return map;
        }

        private byte[] readRequestBodyBytes(HttpExchange ex) throws IOException {
            String lenHeader = ex.getRequestHeaders().getFirst("Content-Length");
            InputStream is = ex.getRequestBody();
            if (lenHeader != null) {
                try {
                    int len = Integer.parseInt(lenHeader.trim());
                    byte[] data = new byte[len];
                    int totalRead = 0;
                    while (totalRead < len) {
                        int r = is.read(data, totalRead, len - totalRead);
                        if (r == -1) break;
                        totalRead += r;
                    }
                    return data;
                } catch (Exception ignored) {}
            }
            ByteArrayOutputStream baos = new ByteArrayOutputStream();
            byte[] buf = new byte[4096];
            int r;
            while ((r = is.read(buf)) > 0) baos.write(buf, 0, r);
            return baos.toByteArray();
        }

        private Map<String, String> parseFormData(HttpExchange ex) throws IOException {
            Map<String, String> map = new HashMap<>();
            String contentType = ex.getRequestHeaders().getFirst("Content-Type");
            if (contentType != null && contentType.contains("multipart/form-data")) {
                Map<String, Object> multi = parseMultipart(ex);
                for (Map.Entry<String, Object> entry : multi.entrySet()) {
                    if (entry.getValue() instanceof String) {
                        map.put(entry.getKey(), (String) entry.getValue());
                    }
                }
                return map;
            }
            byte[] data = readRequestBodyBytes(ex);
            String body = new String(data, "UTF-8");
            for (String pair : body.split("&")) {
                String[] kv = pair.split("=");
                if (kv.length == 2) {
                    map.put(URLDecoder.decode(kv[0], "UTF-8"), URLDecoder.decode(kv[1], "UTF-8"));
                } else if (kv.length == 1 && !kv[0].isEmpty()) {
                    map.put(URLDecoder.decode(kv[0], "UTF-8"), "");
                }
            }
            return map;
        }

        private Map<String, Object> parseMultipart(HttpExchange ex) throws IOException {
            Map<String, Object> map = new HashMap<>();
            String contentType = ex.getRequestHeaders().getFirst("Content-Type");
            if (contentType == null || !contentType.contains("boundary=")) return map;

            String boundary = contentType.substring(contentType.indexOf("boundary=") + 9).trim();
            if (boundary.startsWith("\"") && boundary.endsWith("\"")) {
                boundary = boundary.substring(1, boundary.length() - 1);
            }
            byte[] boundaryBytes = ("--" + boundary).getBytes("ISO-8859-1");

            byte[] data = readRequestBodyBytes(ex);

            int pos = 0;
            while (pos < data.length) {
                int next = indexOf(data, boundaryBytes, pos);
                if (next == -1) break;
                pos = next + boundaryBytes.length;
                if (pos >= data.length || data[pos] == '-') break; // end boundary
                if (data[pos] == '\r' && pos + 1 < data.length && data[pos + 1] == '\n') pos += 2;

                int headerEnd = indexOf(data, "\r\n\r\n".getBytes("ISO-8859-1"), pos);
                if (headerEnd == -1) break;
                String headerStr = new String(data, pos, headerEnd - pos, "UTF-8");
                int bodyStart = headerEnd + 4;
                int bodyEnd = indexOf(data, ("\r\n--" + boundary).getBytes("ISO-8859-1"), bodyStart);
                if (bodyEnd == -1) bodyEnd = indexOf(data, boundaryBytes, bodyStart);
                if (bodyEnd == -1) break;

                String name = null;
                String filename = null;
                for (String hLine : headerStr.split("\r\n")) {
                    if (hLine.toLowerCase().startsWith("content-disposition:")) {
                        for (String part : hLine.split(";")) {
                            part = part.trim();
                            if (part.startsWith("name=")) {
                                name = part.substring(5).replace("\"", "");
                            } else if (part.startsWith("filename=")) {
                                filename = part.substring(9).replace("\"", "");
                            }
                        }
                    }
                }

                if (name != null) {
                    if (filename != null && !filename.isEmpty()) {
                        byte[] fileBytes = Arrays.copyOfRange(data, bodyStart, bodyEnd);
                        if (fileBytes.length > 0) {
                            String lower = filename.toLowerCase();
                            boolean isImg = lower.endsWith(".jpg") || lower.endsWith(".jpeg") || lower.endsWith(".png") || lower.endsWith(".gif") || lower.endsWith(".webp");
                            String folder = isImg ? "images" : "files";
                            String saved = System.currentTimeMillis() + "_" + filename;
                            File targetFile = new File(new File(webappDir, folder), saved);
                            Files.write(targetFile.toPath(), fileBytes);
                            if (isImg) {
                                map.put("_saved_image", saved);
                            } else {
                                map.put("_saved_file", saved);
                            }
                            map.put(name, saved);
                        }
                    } else {
                        String value = new String(data, bodyStart, bodyEnd - bodyStart, "UTF-8");
                        map.put(name, value);
                    }
                }
                pos = bodyEnd;
            }
            return map;
        }

        private int indexOf(byte[] source, byte[] target, int fromIndex) {
            if (fromIndex >= source.length) return -1;
            outer:
            for (int i = fromIndex; i <= source.length - target.length; i++) {
                for (int j = 0; j < target.length; j++) {
                    if (source[i + j] != target[j]) continue outer;
                }
                return i;
            }
            return -1;
        }

        private String getMimeType(String name) {
            String lower = name.toLowerCase();
            if (lower.endsWith(".html") || lower.endsWith(".htm")) return "text/html; charset=UTF-8";
            if (lower.endsWith(".css")) return "text/css; charset=UTF-8";
            if (lower.endsWith(".js")) return "application/javascript; charset=UTF-8";
            if (lower.endsWith(".json")) return "application/json; charset=UTF-8";
            if (lower.endsWith(".png")) return "image/png";
            if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
            if (lower.endsWith(".gif")) return "image/gif";
            if (lower.endsWith(".svg")) return "image/svg+xml";
            if (lower.endsWith(".webp")) return "image/webp";
            if (lower.endsWith(".pdf")) return "application/pdf";
            return "application/octet-stream";
        }
    }
}
