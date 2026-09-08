package servlet;

import javax.servlet.http.*;
import java.io.*;
import java.sql.*;

public class AddSkillServlet extends HttpServlet {
    private static final long serialVersionUID = 1L;

    protected void doPost(HttpServletRequest req, HttpServletResponse res) throws IOException {
        String skill = req.getParameter("skill");
        HttpSession session = req.getSession(false);
        if (session == null || session.getAttribute("userid") == null) {
            res.sendRedirect("login.html");
            return;
        }
        int uid = (Integer) session.getAttribute("userid");

        if (skill != null && !skill.trim().isEmpty()) {
            try {
                Connection con = DBConnection.getConnection();
                int skillId = -1;
                PreparedStatement psFind = con.prepareStatement("SELECT SKILL_ID FROM SKILLS WHERE LOWER(SKILL_NAME)=LOWER(?)");
                psFind.setString(1, skill.trim());
                ResultSet rs = psFind.executeQuery();
                if (rs.next()) {
                    skillId = rs.getInt("SKILL_ID");
                }
                rs.close();
                psFind.close();

                if (skillId == -1) {
                    PreparedStatement ps1 = con.prepareStatement("INSERT INTO SKILLS (SKILL_ID, SKILL_NAME) VALUES (SKILL_SEQ.NEXTVAL, ?)");
                    ps1.setString(1, skill.trim());
                    ps1.executeUpdate();
                    ps1.close();

                    PreparedStatement psGet = con.prepareStatement("SELECT SKILL_ID FROM SKILLS WHERE LOWER(SKILL_NAME)=LOWER(?)");
                    psGet.setString(1, skill.trim());
                    ResultSet rs2 = psGet.executeQuery();
                    if (rs2.next()) skillId = rs2.getInt("SKILL_ID");
                    rs2.close();
                    psGet.close();
                }

                if (skillId > 0) {
                    PreparedStatement ps2 = con.prepareStatement("INSERT INTO USER_SKILLS (USER_ID, SKILL_ID, ENDORSEMENTS) VALUES (?, ?, 0)");
                    ps2.setInt(1, uid);
                    ps2.setInt(2, skillId);
                    ps2.executeUpdate();
                    ps2.close();
                }
            } catch (Exception e) {
                e.printStackTrace();
            }
        }
        res.sendRedirect("profile.html");
    }
}
