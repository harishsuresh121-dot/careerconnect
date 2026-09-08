package com.careerconnect.servlet;

import com.careerconnect.dao.UserDAO;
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

@WebServlet(urlPatterns = {"/api/search", "/SearchServlet"})
public class SearchServlet extends HttpServlet {
    private UserDAO userDAO = new UserDAO();

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
        String path = req.getServletPath();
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
        String query = req.getParameter("q");
        if (query == null) query = req.getParameter("query");

        List<User> results = userDAO.searchUsers(query, currentUserId);

        if (path.startsWith("/api/")) {
            resp.setContentType("application/json;charset=UTF-8");
            PrintWriter out = resp.getWriter();
            StringBuilder sb = new StringBuilder();
            sb.append("{\"success\":true,\"query\":\"").append(JsonUtil.escape(query != null ? query : "")).append("\",\"users\":[");
            for (int i = 0; i < results.size(); i++) {
                sb.append(results.get(i).toJson());
                if (i < results.size() - 1) sb.append(",");
            }
            sb.append("]}");
            out.write(sb.toString());
        } else {
            resp.sendRedirect("search.html?q=" + (query != null ? java.net.URLEncoder.encode(query, "UTF-8") : ""));
        }
    }
}
