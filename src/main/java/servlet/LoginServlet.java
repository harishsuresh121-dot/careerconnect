package servlet;

import javax.servlet.*;
import javax.servlet.http.*;
import java.io.*;
import java.sql.*;

public class LoginServlet extends HttpServlet {
    private static final long serialVersionUID = 1L;

    protected void doPost(HttpServletRequest req, HttpServletResponse res) throws ServletException, IOException {
        res.setContentType("text/html");
        PrintWriter out = res.getWriter();

        String email = req.getParameter("email");
        String password = req.getParameter("password");

        try {
            Connection con = DBConnection.getConnection();
            PreparedStatement ps = con.prepareStatement("SELECT * FROM USERS WHERE LOWER(EMAIL)=LOWER(?) AND PASSWORD=?");
            ps.setString(1, email != null ? email.trim() : "");
            ps.setString(2, password);
            ResultSet rs = ps.executeQuery();

            if (rs.next()) {
                HttpSession session = req.getSession();
                session.setAttribute("userId", rs.getInt("USER_ID"));
                session.setAttribute("userid", rs.getInt("USER_ID"));
                session.setAttribute("userName", rs.getString("NAME"));
                session.setAttribute("username", rs.getString("NAME"));
                res.sendRedirect("feed.html");
            } else {
                out.println("<script>alert('Invalid Credentials'); window.location='login.html';</script>");
            }
            rs.close();
            ps.close();
        } catch (Exception e) {
            e.printStackTrace();
            out.println("<script>alert('Database Error'); window.location='login.html';</script>");
        }
    }
}
