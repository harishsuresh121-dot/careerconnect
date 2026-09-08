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

@WebServlet(urlPatterns = {"/api/auth/*", "/LoginServlet", "/RegisterServlet", "/LogoutServlet"})
public class AuthServlet extends HttpServlet {
    private UserDAO userDAO = new UserDAO();

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
        String path = req.getServletPath();
        String pathInfo = req.getPathInfo();

        if ("/LogoutServlet".equals(path) || (pathInfo != null && pathInfo.equals("/logout"))) {
            HttpSession session = req.getSession(false);
            if (session != null) {
                session.invalidate();
            }
            if ("/LogoutServlet".equals(path)) {
                resp.sendRedirect("login.html");
            } else {
                resp.setContentType("application/json");
                resp.getWriter().write(JsonUtil.success("Logged out successfully"));
            }
            return;
        }

        if (pathInfo != null && pathInfo.equals("/current-user")) {
            resp.setContentType("application/json;charset=UTF-8");
            HttpSession session = req.getSession(false);
            PrintWriter out = resp.getWriter();
            if (session != null && session.getAttribute("userId") != null) {
                int userId = (Integer) session.getAttribute("userId");
                User user = userDAO.findById(userId);
                if (user != null) {
                    out.write("{\"success\":true,\"user\":" + user.toJson() + "}");
                    return;
                }
            }
            out.write("{\"success\":false,\"error\":\"Not authenticated\"}");
            return;
        }

        resp.sendRedirect("login.html");
    }

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
        String path = req.getServletPath();
        String pathInfo = req.getPathInfo();
        resp.setContentType("application/json;charset=UTF-8");
        PrintWriter out = resp.getWriter();

        if ("/LoginServlet".equals(path) || (pathInfo != null && pathInfo.equals("/login"))) {
            String email = req.getParameter("email");
            String password = req.getParameter("password");

            if (email == null || password == null || email.trim().isEmpty() || password.trim().isEmpty()) {
                if ("/LoginServlet".equals(path)) {
                    resp.setContentType("text/html");
                    out.println("<script>alert('Please fill in all fields.'); window.history.back();</script>");
                } else {
                    out.write(JsonUtil.error("Please provide both email and password."));
                }
                return;
            }

            User user = userDAO.authenticate(email, password);
            if (user != null) {
                HttpSession session = req.getSession(true);
                session.setAttribute("userId", user.getUserId());
                session.setAttribute("userid", user.getUserId());
                session.setAttribute("userName", user.getName());
                session.setAttribute("username", user.getName());
                session.setAttribute("userEmail", user.getEmail());

                if ("/LoginServlet".equals(path)) {
                    resp.sendRedirect("feed.html");
                } else {
                    out.write("{\"success\":true,\"message\":\"Login successful\",\"user\":" + user.toJson() + ",\"redirect\":\"feed.html\"}");
                }
            } else {
                if ("/LoginServlet".equals(path)) {
                    resp.setContentType("text/html");
                    out.println("<script>alert('Invalid email or password.'); window.history.back();</script>");
                } else {
                    out.write(JsonUtil.error("Invalid email or password."));
                }
            }
            return;
        }

        if ("/RegisterServlet".equals(path) || (pathInfo != null && pathInfo.equals("/register"))) {
            String name = req.getParameter("name");
            String email = req.getParameter("email");
            String password = req.getParameter("password");
            String headline = req.getParameter("headline");

            if (name == null || email == null || password == null || name.trim().isEmpty() || email.trim().isEmpty() || password.trim().isEmpty()) {
                if ("/RegisterServlet".equals(path)) {
                    resp.setContentType("text/html");
                    out.println("<script>alert('Please fill in all required fields.'); window.history.back();</script>");
                } else {
                    out.write(JsonUtil.error("Please fill in all required fields."));
                }
                return;
            }

            int newUserId = userDAO.register(name, email, password, headline);
            if (newUserId > 0) {
                HttpSession session = req.getSession(true);
                session.setAttribute("userId", newUserId);
                session.setAttribute("userid", newUserId);
                session.setAttribute("userName", name.trim());
                session.setAttribute("username", name.trim());
                session.setAttribute("userEmail", email.trim().toLowerCase());

                if ("/RegisterServlet".equals(path)) {
                    resp.sendRedirect("feed.html");
                } else {
                    out.write("{\"success\":true,\"message\":\"Registration successful!\",\"redirect\":\"feed.html\"}");
                }
            } else {
                if ("/RegisterServlet".equals(path)) {
                    resp.setContentType("text/html");
                    out.println("<script>alert('Registration failed. Email may already be in use.'); window.history.back();</script>");
                } else {
                    out.write(JsonUtil.error("Registration failed. Email may already be registered."));
                }
            }
        }
    }
}
