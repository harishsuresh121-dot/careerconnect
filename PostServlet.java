package servlet;

import javax.servlet.*;
import javax.servlet.annotation.MultipartConfig;
import javax.servlet.http.*;
import java.io.*;
import java.sql.*;

@MultipartConfig
public class PostServlet extends HttpServlet {
    private static final long serialVersionUID = 1L;

    protected void doPost(HttpServletRequest request, HttpServletResponse response) throws ServletException, IOException {
        HttpSession session = request.getSession(false);
        if (session == null || session.getAttribute("userid") == null) {
            response.sendRedirect("login.html");
            return;
        }

        int userid = (Integer) session.getAttribute("userid");
        String content = request.getParameter("content");

        Part filePart = request.getPart("file");
        if (filePart == null) filePart = request.getPart("photo");

        String savedFileName = null;
        if (filePart != null && filePart.getSize() > 0) {
            String fileName = filePart.getSubmittedFileName();
            if (fileName != null && !fileName.isEmpty()) {
                String folderName = fileName.toLowerCase().matches(".*\\.(jpg|jpeg|png|gif|webp)$") ? "images" : "files";
                String uploadPath = request.getServletContext().getRealPath("") + File.separator + folderName;
                File dir = new File(uploadPath);
                if (!dir.exists()) dir.mkdirs();

                savedFileName = System.currentTimeMillis() + "_" + fileName;
                filePart.write(uploadPath + File.separator + savedFileName);
            }
        }

        try {
            Connection con = DBConnection.getConnection();
            PreparedStatement ps = con.prepareStatement("INSERT INTO POSTS (POST_ID, USER_ID, CONTENT, IMAGE, POST_DATE, LIKES_COUNT) VALUES (POST_SEQ.NEXTVAL, ?, ?, ?, CURRENT_TIMESTAMP, 0)");
            ps.setInt(1, userid);
            ps.setString(2, content != null ? content : "");
            ps.setString(3, savedFileName);
            ps.executeUpdate();
            ps.close();
            response.sendRedirect("feed.html");
        } catch (Exception e) {
            e.printStackTrace();
            response.sendRedirect("feed.html");
        }
    }
}
