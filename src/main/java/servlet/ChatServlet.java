package servlet;

import javax.servlet.*;
import javax.servlet.http.*;
import java.io.*;

public class ChatServlet extends HttpServlet {
    private static final long serialVersionUID = 1L;

    protected void doGet(HttpServletRequest req, HttpServletResponse res) throws ServletException, IOException {
        HttpSession session = req.getSession(false);
        if (session == null || session.getAttribute("userid") == null) {
            res.sendRedirect("login.html");
            return;
        }

        String receiverId = req.getParameter("receiverId");
        if (receiverId != null) {
            res.sendRedirect("messages.html?receiverId=" + receiverId);
        } else {
            res.sendRedirect("messages.html");
        }
    }
}
