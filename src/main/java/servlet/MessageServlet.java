package servlet;

import javax.servlet.*;
import javax.servlet.http.*;
import java.io.*;
import java.sql.*;

public class MessageServlet extends HttpServlet {
    private static final long serialVersionUID = 1L;

    protected void doPost(HttpServletRequest req, HttpServletResponse res) throws ServletException, IOException {
        HttpSession session = req.getSession(false);
        if (session == null || session.getAttribute("userid") == null) {
            res.sendRedirect("login.html");
            return;
        }

        int senderId = (Integer) session.getAttribute("userid");
        int receiverId = Integer.parseInt(req.getParameter("receiver"));
        String content = req.getParameter("message");

        try {
            Connection con = DBConnection.getConnection();
            PreparedStatement ps = con.prepareStatement(
                "INSERT INTO MESSAGES (MESSAGE_ID, SENDER_ID, RECEIVER_ID, CONTENT, MSG_DATE, IS_READ) VALUES(MESSAGE_SEQ.NEXTVAL, ?, ?, ?, CURRENT_TIMESTAMP, 0)");
            ps.setInt(1, senderId);
            ps.setInt(2, receiverId);
            ps.setString(3, content);
            ps.executeUpdate();
            ps.close();
            res.sendRedirect("messages.html?receiverId=" + receiverId);
        } catch (Exception e) {
            e.printStackTrace();
            res.sendRedirect("messages.html");
        }
    }
}
