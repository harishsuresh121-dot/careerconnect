package servlet;

import javax.servlet.*;
import javax.servlet.http.*;
import java.io.*;
import java.sql.*;

public class DeletePostServlet extends HttpServlet {
    private static final long serialVersionUID = 1L;

    protected void doGet(HttpServletRequest req, HttpServletResponse res) throws ServletException, IOException {
        HttpSession session = req.getSession(false);
        if (session == null || session.getAttribute("userid") == null) {
            res.sendRedirect("login.html");
            return;
        }

        int myId = (Integer) session.getAttribute("userid");
        String postIdParam = req.getParameter("postId");

        if (postIdParam != null) {
            try {
                int postId = Integer.parseInt(postIdParam.trim());
                Connection con = DBConnection.getConnection();
                PreparedStatement ps = con.prepareStatement("DELETE FROM POSTS WHERE POST_ID=? AND USER_ID=?");
                ps.setInt(1, postId);
                ps.setInt(2, myId);
                ps.executeUpdate();
                ps.close();
            } catch (Exception e) {
                e.printStackTrace();
            }
        }
        res.sendRedirect("feed.html");
    }
}
