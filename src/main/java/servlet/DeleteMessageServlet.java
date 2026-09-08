package servlet;

import javax.servlet.*;
import javax.servlet.http.*;
import java.io.*;
import java.sql.*;

public class DeleteMessageServlet extends HttpServlet {
    private static final long serialVersionUID = 1L;

    protected void doGet(HttpServletRequest req, HttpServletResponse res) throws ServletException, IOException {
        HttpSession session = req.getSession(false);
        if (session == null || session.getAttribute("userid") == null) {
            res.sendRedirect("login.html");
            return;
        }

        int myId = (Integer) session.getAttribute("userid");
        String msgIdParam = req.getParameter("msgId");
        String rid = req.getParameter("rid");

        if (msgIdParam != null) {
            try {
                int msgId = Integer.parseInt(msgIdParam.trim());
                Connection con = DBConnection.getConnection();
                PreparedStatement ps = con.prepareStatement("DELETE FROM MESSAGES WHERE MESSAGE_ID=? AND SENDER_ID=?");
                ps.setInt(1, msgId);
                ps.setInt(2, myId);
                ps.executeUpdate();
                ps.close();
            } catch (Exception e) {
                e.printStackTrace();
            }
        }
        res.sendRedirect("messages.html" + (rid != null ? "?receiverId=" + rid : ""));
    }
}
