package servlet;

import javax.servlet.*;
import javax.servlet.http.*;
import java.io.*;
import java.sql.*;

public class RejectConnectionServlet extends HttpServlet {
    private static final long serialVersionUID = 1L;

    protected void doGet(HttpServletRequest req, HttpServletResponse res) throws ServletException, IOException {
        HttpSession session = req.getSession(false);
        if (session == null || session.getAttribute("userid") == null) {
            res.sendRedirect("login.html");
            return;
        }

        int myId = (Integer) session.getAttribute("userid");
        String cidParam = req.getParameter("cid");

        if (cidParam != null) {
            try {
                int cid = Integer.parseInt(cidParam.trim());
                Connection con = DBConnection.getConnection();
                PreparedStatement ps = con.prepareStatement("DELETE FROM CONNECTIONS WHERE CONNECTION_ID=? AND (SENDER_ID=? OR RECEIVER_ID=?)");
                ps.setInt(1, cid);
                ps.setInt(2, myId);
                ps.setInt(3, myId);
                ps.executeUpdate();
                ps.close();
            } catch (Exception e) {
                e.printStackTrace();
            }
        }
        res.sendRedirect("network.html");
    }
}
