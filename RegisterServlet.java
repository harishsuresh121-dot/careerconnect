package servlet;

import java.io.*;
import javax.servlet.*;
import javax.servlet.http.*;
import java.sql.*;

public class RegisterServlet extends HttpServlet {
    private static final long serialVersionUID = 1L;

    protected void doPost(HttpServletRequest request, HttpServletResponse response) throws ServletException, IOException {
        String name = request.getParameter("name");
        String email = request.getParameter("email");
        String password = request.getParameter("password");
        String headline = request.getParameter("headline");
        if (headline == null || headline.isEmpty()) headline = "Professional at CareerConnect";

        PrintWriter out = response.getWriter();
        try {
            Connection con = DBConnection.getConnection();
            PreparedStatement ps = con.prepareStatement("INSERT INTO USERS (USER_ID, NAME, EMAIL, PASSWORD, HEADLINE) VALUES (USER_SEQ.NEXTVAL, ?, ?, ?, ?)");
            ps.setString(1, name);
            ps.setString(2, email.toLowerCase());
            ps.setString(3, password);
            ps.setString(4, headline);
            ps.executeUpdate();
            ps.close();

            // Create initial profile
            PreparedStatement psGet = con.prepareStatement("SELECT USER_ID FROM USERS WHERE LOWER(EMAIL)=LOWER(?)");
            psGet.setString(1, email.toLowerCase());
            ResultSet rs = psGet.executeQuery();
            if (rs.next()) {
                int uid = rs.getInt("USER_ID");
                PreparedStatement psP = con.prepareStatement("INSERT INTO PROFILE (PROFILE_ID, USER_ID, BIO, LOCATION, IMAGE) VALUES (PROFILE_SEQ.NEXTVAL, ?, 'Welcome to my profile!', 'Location not set', 'default_avatar.png')");
                psP.setInt(1, uid);
                psP.executeUpdate();
                psP.close();
            }
            rs.close();
            psGet.close();

            out.println("<script>alert('Registration Successful! Please login.'); window.location='login.html';</script>");
        } catch (Exception e) {
            e.printStackTrace();
            out.println("<script>alert('Email already exists or Database Error.'); history.back();</script>");
        }
    }
}
