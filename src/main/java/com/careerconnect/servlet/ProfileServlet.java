package com.careerconnect.servlet;

import com.careerconnect.dao.ProfileDAO;
import com.careerconnect.dao.UserDAO;
import com.careerconnect.model.Profile;
import com.careerconnect.model.User;
import com.careerconnect.util.JsonUtil;

import javax.servlet.ServletException;
import javax.servlet.annotation.MultipartConfig;
import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import javax.servlet.http.HttpSession;
import javax.servlet.http.Part;
import java.io.File;
import java.io.IOException;
import java.io.PrintWriter;

@WebServlet(urlPatterns = {
    "/api/profile/*", 
    "/ProfileServlet", 
    "/DashboardServlet", 
    "/ViewUserProfileServlet", 
    "/UpdateDPServlet"
})
@MultipartConfig(fileSizeThreshold = 1024 * 1024 * 2, maxFileSize = 1024 * 1024 * 10, maxRequestSize = 1024 * 1024 * 25)
public class ProfileServlet extends HttpServlet {
    private ProfileDAO profileDAO = new ProfileDAO();
    private UserDAO userDAO = new UserDAO();

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
        String path = req.getServletPath();
        HttpSession session = req.getSession(false);

        if (session == null || session.getAttribute("userId") == null) {
            if (path.startsWith("/api/")) {
                resp.setContentType("application/json");
                resp.getWriter().write(JsonUtil.error("Unauthorized"));
            } else {
                resp.sendRedirect("login.html");
            }
            return;
        }

        int currentUserId = (Integer) session.getAttribute("userId");
        int targetUserId = currentUserId;

        String targetParam = req.getParameter("userId");
        if (targetParam == null) targetParam = req.getParameter("userid");

        if (targetParam != null && !targetParam.trim().isEmpty()) {
            try {
                targetUserId = Integer.parseInt(targetParam.trim());
            } catch (NumberFormatException ignored) {}
        } else {
            String pathInfo = req.getPathInfo();
            if (pathInfo != null && pathInfo.length() > 1) {
                try {
                    targetUserId = Integer.parseInt(pathInfo.substring(1));
                } catch (NumberFormatException ignored) {}
            }
        }

        Profile profile = profileDAO.getProfileByUserId(targetUserId);

        if (path.startsWith("/api/")) {
            resp.setContentType("application/json;charset=UTF-8");
            PrintWriter out = resp.getWriter();
            if (profile != null) {
                out.write("{\"success\":true,\"profile\":" + profile.toJson() + ",\"isSelf\":" + (targetUserId == currentUserId) + "}");
            } else {
                out.write(JsonUtil.error("Profile not found"));
            }
        } else {
            if (targetUserId == currentUserId) {
                resp.sendRedirect("profile.html");
            } else {
                resp.sendRedirect("user_profile.html?userId=" + targetUserId);
            }
        }
    }

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
        String path = req.getServletPath();
        String pathInfo = req.getPathInfo();
        HttpSession session = req.getSession(false);

        if (session == null || session.getAttribute("userId") == null) {
            if (path.startsWith("/api/")) {
                resp.setContentType("application/json");
                resp.getWriter().write(JsonUtil.error("Unauthorized"));
            } else {
                resp.sendRedirect("login.html");
            }
            return;
        }

        int userId = (Integer) session.getAttribute("userId");
        resp.setContentType("application/json;charset=UTF-8");
        PrintWriter out = resp.getWriter();

        if ("/UpdateDPServlet".equals(path) || (pathInfo != null && pathInfo.equals("/avatar"))) {
            try {
                Part filePart = req.getPart("photo");
                if (filePart == null) filePart = req.getPart("image");
                if (filePart != null && filePart.getSize() > 0) {
                    String fileName = extractFileName(filePart);
                    String savedName = "avatar_" + userId + "_" + System.currentTimeMillis() + getExtension(fileName);
                    
                    String uploadPath = req.getServletContext().getRealPath("") + File.separator + "images";
                    File dir = new File(uploadPath);
                    if (!dir.exists()) dir.mkdirs();
                    
                    filePart.write(uploadPath + File.separator + savedName);
                    profileDAO.updateAvatar(userId, savedName);

                    if ("/UpdateDPServlet".equals(path)) {
                        resp.sendRedirect("profile.html");
                    } else {
                        out.write("{\"success\":true,\"message\":\"Avatar updated successfully\",\"imageUrl\":\"images/" + savedName + "\"}");
                    }
                    return;
                }
            } catch (Exception e) {
                e.printStackTrace();
            }
            if ("/UpdateDPServlet".equals(path)) {
                resp.sendRedirect("profile.html");
            } else {
                out.write(JsonUtil.error("Failed to upload avatar image."));
            }
            return;
        }

        // Profile Text Information Update
        String name = req.getParameter("name");
        String headline = req.getParameter("headline");
        String bio = req.getParameter("bio");
        String location = req.getParameter("location");
        String company = req.getParameter("company");
        String education = req.getParameter("education");
        String phone = req.getParameter("phone");
        String website = req.getParameter("website");

        if (name == null || name.trim().isEmpty()) {
            User u = userDAO.findById(userId);
            if (u != null) name = u.getName();
        }

        boolean updated = profileDAO.updateProfile(userId, name, headline, bio, location, company, education, phone, website);
        if (updated) {
            session.setAttribute("userName", name);
            session.setAttribute("username", name);
            if (path.startsWith("/api/")) {
                out.write(JsonUtil.success("Profile updated successfully!"));
            } else {
                resp.sendRedirect("profile.html");
            }
        } else {
            if (path.startsWith("/api/")) {
                out.write(JsonUtil.error("Failed to update profile."));
            } else {
                resp.sendRedirect("profile.html?error=1");
            }
        }
    }

    private String extractFileName(Part part) {
        String contentDisp = part.getHeader("content-disposition");
        for (String s : contentDisp.split(";")) {
            if (s.trim().startsWith("filename")) {
                return s.substring(s.indexOf("=") + 2, s.length() - 1);
            }
        }
        return "avatar.png";
    }

    private String getExtension(String fileName) {
        int dot = fileName.lastIndexOf('.');
        return dot >= 0 ? fileName.substring(dot) : ".png";
    }
}
