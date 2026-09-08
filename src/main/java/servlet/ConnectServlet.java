package servlet;

import javax.servlet.*;
import javax.servlet.http.*;
import java.io.*;
import java.sql.*;

public class ConnectServlet extends HttpServlet {
    private static final long serialVersionUID = 1L;

    protected void doGet(HttpServletRequest req, HttpServletResponse res) throws ServletException, IOException {
        HttpSession session = req.getSession(false);
        if (session == null || session.getAttribute("userid") == null) {
            res.sendRedirect("login.html");
            return;
        }

        int senderId = (Integer) session.getAttribute("userid");
        String targetParam = req.getParameter("userid");

        if (targetParam != null) {
            try {
                int receiverId = Integer.parseInt(targetParam.trim());
                Connection con = DBConnection.getConnection();
                PreparedStatement ps = con.prepareStatement(
                    "INSERT INTO CONNECTIONS (CONNECTION_ID, SENDER_ID, RECEIVER_ID, STATUS) VALUES (CONNECTION_SEQ.NEXTVAL, ?, ?, 'PENDING')");
                ps.setInt(1, senderId);
                ps.setInt(2, receiverId);
                ps.executeUpdate();
                ps.close();
            } catch (Exception e) {
                e.printStackTrace();
            }
        }
        res.sendRedirect("network.html");
    }
}
