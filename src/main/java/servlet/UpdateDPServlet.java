package servlet;

import javax.servlet.ServletException;
import javax.servlet.annotation.MultipartConfig;
import javax.servlet.http.*;
import java.io.*;
import java.sql.*;

@MultipartConfig
public class UpdateDPServlet extends HttpServlet {
    private static final long serialVersionUID = 1L;

    protected void doPost(HttpServletRequest req, HttpServletResponse res) throws IOException, ServletException {
        HttpSession session = req.getSession(false);
        if (session == null || session.getAttribute("userid") == null) {
            res.sendRedirect("login.html");
            return;
        }

        int uid = (Integer) session.getAttribute("userid");
        Part part = req.getPart("photo");
        if (part == null) part = req.getPart("image");

        if (part != null && part.getSize() > 0) {
            String fileName = "avatar_" + uid + "_" + System.currentTimeMillis() + ".png";
            String path = req.getServletContext().getRealPath("") + File.separator + "images";
            File f = new File(path);
            if (!f.exists()) f.mkdirs();
            part.write(path + File.separator + fileName);

            try {
                Connection con = DBConnection.getConnection();
                PreparedStatement chk = con.prepareStatement("SELECT * FROM PROFILE WHERE USER_ID=?");
                chk.setInt(1, uid);
                ResultSet rs = chk.executeQuery();
                if (rs.next()) {
                    PreparedStatement ps = con.prepareStatement("UPDATE PROFILE SET IMAGE=? WHERE USER_ID=?");
                    ps.setString(1, fileName);
                    ps.setInt(2, uid);
                    ps.executeUpdate();
                    ps.close();
                } else {
                    PreparedStatement ps = con.prepareStatement("INSERT INTO PROFILE(PROFILE_ID, USER_ID, IMAGE) VALUES(PROFILE_SEQ.NEXTVAL, ?, ?)");
                    ps.setInt(1, uid);
                    ps.setString(2, fileName);
                    ps.executeUpdate();
                    ps.close();
                }
                rs.close();
                chk.close();
            } catch (Exception e) {
                e.printStackTrace();
            }
        }
        res.sendRedirect("profile.html");
    }
}
