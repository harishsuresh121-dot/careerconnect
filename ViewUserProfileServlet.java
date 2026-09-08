package servlet;

import javax.servlet.*;
import javax.servlet.http.*;
import java.io.*;

public class ViewUserProfileServlet extends HttpServlet {
    private static final long serialVersionUID = 1L;

    protected void doGet(HttpServletRequest req, HttpServletResponse res) throws ServletException, IOException {
        HttpSession session = req.getSession(false);
        if (session == null || session.getAttribute("userid") == null) {
            res.sendRedirect("login.html");
            return;
        }

        String userIdParam = req.getParameter("userId");
        if (userIdParam == null) userIdParam = req.getParameter("userid");

        if (userIdParam != null) {
            res.sendRedirect("user_profile.html?userId=" + userIdParam);
        } else {
            res.sendRedirect("profile.html");
        }
    }
}
