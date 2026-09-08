package servlet;

import javax.servlet.*;
import javax.servlet.http.*;
import java.io.*;
import java.sql.*;

public class ProfileServlet extends HttpServlet {
    private static final long serialVersionUID = 1L;

    protected void doPost(HttpServletRequest req, HttpServletResponse res) throws ServletException, IOException {
        HttpSession session = req.getSession(false);
        if (session == null || session.getAttribute("userid") == null) {
            res.sendRedirect("login.html");
            return;
        }

        int userid = (Integer) session.getAttribute("userid");
        String bio = req.getParameter("bio");
        String location = req.getParameter("location");

        try {
            Connection con = DBConnection.getConnection();
            PreparedStatement checkPs = con.prepareStatement("SELECT * FROM PROFILE WHERE USER_ID=?");
            checkPs.setInt(1, userid);
            ResultSet rs = checkPs.executeQuery();

            if (rs.next()) {
                PreparedStatement ps = con.prepareStatement("UPDATE PROFILE SET BIO=?, LOCATION=? WHERE USER_ID=?");
                ps.setString(1, bio);
                ps.setString(2, location);
                ps.setInt(3, userid);
                ps.executeUpdate();
                ps.close();
            } else {
                PreparedStatement ps = con.prepareStatement("INSERT INTO PROFILE (PROFILE_ID, USER_ID, BIO, LOCATION) VALUES (PROFILE_SEQ.NEXTVAL, ?, ?, ?)");
                ps.setInt(1, userid);
                ps.setString(2, bio);
                ps.setString(3, location);
                ps.executeUpdate();
                ps.close();
            }
            rs.close();
            checkPs.close();
            res.sendRedirect("profile.html");
        } catch (Exception e) {
            e.printStackTrace();
            res.sendRedirect("profile.html?error=1");
        }
    }
}
