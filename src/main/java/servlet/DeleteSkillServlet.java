package servlet;

import javax.servlet.http.*;
import java.io.*;
import java.sql.*;

public class DeleteSkillServlet extends HttpServlet {
    private static final long serialVersionUID = 1L;

    protected void doGet(HttpServletRequest req, HttpServletResponse res) throws IOException {
        HttpSession session = req.getSession(false);
        if (session == null || session.getAttribute("userid") == null) {
            res.sendRedirect("login.html");
            return;
        }

        int uid = (Integer) session.getAttribute("userid");
        String skillIdParam = req.getParameter("skillId");

        if (skillIdParam != null) {
            try {
                int skillId = Integer.parseInt(skillIdParam.trim());
                Connection con = DBConnection.getConnection();
                PreparedStatement ps = con.prepareStatement("DELETE FROM USER_SKILLS WHERE USER_ID=? AND SKILL_ID=?");
                ps.setInt(1, uid);
                ps.setInt(2, skillId);
                ps.executeUpdate();
                ps.close();
            } catch (Exception e) {
                e.printStackTrace();
            }
        }
        res.sendRedirect("profile.html");
    }
}
