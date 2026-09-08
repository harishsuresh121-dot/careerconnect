package com.careerconnect.servlet;

import com.careerconnect.dao.ConnectionDAO;
import com.careerconnect.dao.UserDAO;
import com.careerconnect.model.Connection;
import com.careerconnect.model.User;
import com.careerconnect.util.JsonUtil;

import javax.servlet.ServletException;
import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import javax.servlet.http.HttpSession;
import java.io.IOException;
import java.io.PrintWriter;
import java.util.List;

@WebServlet(urlPatterns = {
    "/api/network/*",
    "/ConnectServlet",
    "/FindPeopleServlet",
    "/ViewRequestsServlet",
    "/AcceptConnectionServlet",
    "/RejectConnectionServlet",
    "/ViewConnectionsServlet"
})
public class NetworkServlet extends HttpServlet {
    private ConnectionDAO connectionDAO = new ConnectionDAO();
    private UserDAO userDAO = new UserDAO();

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
        String path = req.getServletPath();
        String pathInfo = req.getPathInfo();
        HttpSession session = req.getSession(false);

        if (session == null || session.getAttribute("userId") == null) {
            if (path.startsWith("/api/")) {
                resp.setContentType("application/json");
                resp.getWriter().write(JsonUtil.error("Unauthorized"));
            } else {
                resp.sendRedirect("login.html");
            }
            return;
        }

        int currentUserId = (Integer) session.getAttribute("userId");
        resp.setContentType("application/json;charset=UTF-8");
        PrintWriter out = resp.getWriter();

        // 1. Connection status check
        if (pathInfo != null && pathInfo.equals("/status")) {
            String targetIdParam = req.getParameter("userId");
            if (targetIdParam != null) {
                try {
                    int targetId = Integer.parseInt(targetIdParam.trim());
                    String status = connectionDAO.getConnectionStatus(currentUserId, targetId);
                    out.write("{\"success\":true,\"status\":\"" + status + "\"}");
                    return;
                } catch (Exception ignored) {}
            }
            out.write(JsonUtil.error("Invalid target user ID"));
            return;
        }

        // 2. Pending invitations
        if ("/ViewRequestsServlet".equals(path) || (pathInfo != null && pathInfo.equals("/invitations"))) {
            if (path.startsWith("/api/")) {
                List<Connection> invs = connectionDAO.getPendingInvitations(currentUserId);
                StringBuilder sb = new StringBuilder();
                sb.append("{\"success\":true,\"invitations\":[");
                for (int i = 0; i < invs.size(); i++) {
                    sb.append(invs.get(i).toJson());
                    if (i < invs.size() - 1) sb.append(",");
                }
                sb.append("]}");
                out.write(sb.toString());
            } else {
                resp.sendRedirect("network.html#invitations");
            }
            return;
        }

        // 3. Accepted connections
        if ("/ViewConnectionsServlet".equals(path) || (pathInfo != null && pathInfo.equals("/connections"))) {
            if (path.startsWith("/api/")) {
                List<Connection> conns = connectionDAO.getAcceptedConnections(currentUserId);
                StringBuilder sb = new StringBuilder();
                sb.append("{\"success\":true,\"connections\":[");
                for (int i = 0; i < conns.size(); i++) {
                    sb.append(conns.get(i).toJson());
                    if (i < conns.size() - 1) sb.append(",");
                }
                sb.append("]}");
                out.write(sb.toString());
            } else {
                resp.sendRedirect("network.html#connections");
            }
            return;
        }

        // 4. Recommendations / People You May Know
        if ("/FindPeopleServlet".equals(path) || (pathInfo != null && pathInfo.equals("/recommendations"))) {
            if (path.startsWith("/api/")) {
                List<User> recs = userDAO.getRecommendations(currentUserId, 15);
                StringBuilder sb = new StringBuilder();
                sb.append("{\"success\":true,\"recommendations\":[");
                for (int i = 0; i < recs.size(); i++) {
                    sb.append(recs.get(i).toJson());
                    if (i < recs.size() - 1) sb.append(",");
                }
                sb.append("]}");
                out.write(sb.toString());
            } else {
                resp.sendRedirect("network.html");
            }
            return;
        }

        // 5. Connect shortcut
        if ("/ConnectServlet".equals(path)) {
            String targetIdParam = req.getParameter("userid");
            if (targetIdParam != null) {
                try {
                    int targetId = Integer.parseInt(targetIdParam.trim());
                    connectionDAO.sendRequest(currentUserId, targetId);
                } catch (Exception ignored) {}
            }
            resp.sendRedirect("network.html");
            return;
        }

        // 6. Accept shortcut
        if ("/AcceptConnectionServlet".equals(path)) {
            String cidParam = req.getParameter("cid");
            if (cidParam != null) {
                try {
                    int cid = Integer.parseInt(cidParam.trim());
                    connectionDAO.acceptRequest(cid, currentUserId);
                } catch (Exception ignored) {}
            }
            resp.sendRedirect("network.html");
            return;
        }

        // 7. Reject shortcut
        if ("/RejectConnectionServlet".equals(path)) {
            String cidParam = req.getParameter("cid");
            if (cidParam != null) {
                try {
                    int cid = Integer.parseInt(cidParam.trim());
                    connectionDAO.rejectOrWithdraw(cid, currentUserId);
                } catch (Exception ignored) {}
            }
            resp.sendRedirect("network.html");
            return;
        }

        resp.sendRedirect("network.html");
    }

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
        String pathInfo = req.getPathInfo();
        HttpSession session = req.getSession(false);
        resp.setContentType("application/json;charset=UTF-8");
        PrintWriter out = resp.getWriter();

        if (session == null || session.getAttribute("userId") == null) {
            out.write(JsonUtil.error("Unauthorized"));
            return;
        }

        int currentUserId = (Integer) session.getAttribute("userId");

        if (pathInfo != null && pathInfo.equals("/connect")) {
            String targetParam = req.getParameter("userId");
            if (targetParam != null) {
                try {
                    int targetId = Integer.parseInt(targetParam.trim());
                    boolean ok = connectionDAO.sendRequest(currentUserId, targetId);
                    if (ok) {
                        out.write(JsonUtil.success("Connection request sent"));
                        return;
                    }
                } catch (Exception ignored) {}
            }
            out.write(JsonUtil.error("Failed to send request or already pending"));
            return;
        }

        if (pathInfo != null && pathInfo.equals("/accept")) {
            String cidParam = req.getParameter("connectionId");
            if (cidParam != null) {
                try {
                    int cid = Integer.parseInt(cidParam.trim());
                    boolean ok = connectionDAO.acceptRequest(cid, currentUserId);
                    if (ok) {
                        out.write(JsonUtil.success("Connection request accepted"));
                        return;
                    }
                } catch (Exception ignored) {}
            }
            out.write(JsonUtil.error("Failed to accept request"));
            return;
        }

        if (pathInfo != null && pathInfo.equals("/reject")) {
            String cidParam = req.getParameter("connectionId");
            if (cidParam != null) {
                try {
                    int cid = Integer.parseInt(cidParam.trim());
                    boolean ok = connectionDAO.rejectOrWithdraw(cid, currentUserId);
                    if (ok) {
                        out.write(JsonUtil.success("Invitation removed"));
                        return;
                    }
                } catch (Exception ignored) {}
            }
            out.write(JsonUtil.error("Failed to reject request"));
            return;
        }
    }
}
