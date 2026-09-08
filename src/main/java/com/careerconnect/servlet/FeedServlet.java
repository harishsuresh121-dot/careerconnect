package com.careerconnect.servlet;

import com.careerconnect.dao.PostDAO;
import com.careerconnect.model.Post;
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
import java.util.List;

@WebServlet(urlPatterns = {
    "/api/feed/*",
    "/ViewFeedServlet",
    "/PostServlet",
    "/DeletePostServlet"
})
@MultipartConfig(fileSizeThreshold = 1024 * 1024 * 2, maxFileSize = 1024 * 1024 * 15, maxRequestSize = 1024 * 1024 * 30)
public class FeedServlet extends HttpServlet {
    private PostDAO postDAO = new PostDAO();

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

        // Check if requesting specific user's posts
        String userParam = req.getParameter("userId");
        List<Post> posts;
        if (userParam != null && !userParam.trim().isEmpty()) {
            int targetUserId = Integer.parseInt(userParam.trim());
            posts = postDAO.getPostsByUserId(targetUserId, currentUserId);
        } else {
            posts = postDAO.getFeedPosts(currentUserId);
        }

        if (path.startsWith("/api/")) {
            resp.setContentType("application/json;charset=UTF-8");
            PrintWriter out = resp.getWriter();
            StringBuilder sb = new StringBuilder();
            sb.append("{\"success\":true,\"posts\":[");
            for (int i = 0; i < posts.size(); i++) {
                sb.append(posts.get(i).toJson());
                if (i < posts.size() - 1) sb.append(",");
            }
            sb.append("]}");
            out.write(sb.toString());
        } else {
            resp.sendRedirect("feed.html");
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

        int currentUserId = (Integer) session.getAttribute("userId");

        // Handle Delete Post
        if ("/DeletePostServlet".equals(path) || (pathInfo != null && pathInfo.equals("/delete"))) {
            String postIdParam = req.getParameter("postId");
            if (postIdParam != null) {
                try {
                    int postId = Integer.parseInt(postIdParam.trim());
                    postDAO.deletePost(postId, currentUserId);
                } catch (Exception ignored) {}
            }
            if (path.startsWith("/api/")) {
                resp.setContentType("application/json");
                resp.getWriter().write(JsonUtil.success("Post deleted successfully"));
            } else {
                resp.sendRedirect("feed.html");
            }
            return;
        }

        // Handle Create Post
        String content = req.getParameter("content");
        if (content == null || content.trim().isEmpty()) {
            if (path.startsWith("/api/")) {
                resp.setContentType("application/json");
                resp.getWriter().write(JsonUtil.error("Post content cannot be empty"));
            } else {
                resp.sendRedirect("feed.html");
            }
            return;
        }

        String savedImage = null;
        String savedFile = null;

        try {
            Part filePart = req.getPart("file");
            if (filePart == null) filePart = req.getPart("image");
            if (filePart != null && filePart.getSize() > 0) {
                String fileName = extractFileName(filePart);
                if (fileName != null && !fileName.isEmpty()) {
                    String lower = fileName.toLowerCase();
                    boolean isImg = lower.endsWith(".jpg") || lower.endsWith(".jpeg") || lower.endsWith(".png") || lower.endsWith(".gif") || lower.endsWith(".webp");
                    String folder = isImg ? "images" : "files";
                    String uniqueName = System.currentTimeMillis() + "_" + fileName;

                    String uploadPath = req.getServletContext().getRealPath("") + File.separator + folder;
                    File dir = new File(uploadPath);
                    if (!dir.exists()) dir.mkdirs();

                    filePart.write(uploadPath + File.separator + uniqueName);
                    if (isImg) {
                        savedImage = uniqueName;
                    } else {
                        savedFile = uniqueName;
                    }
                }
            }
        } catch (Exception e) {
            e.printStackTrace();
        }

        boolean created = postDAO.createPost(currentUserId, content.trim(), savedImage, savedFile);

        if (path.startsWith("/api/")) {
            resp.setContentType("application/json;charset=UTF-8");
            if (created) {
                resp.getWriter().write(JsonUtil.success("Post published successfully!"));
            } else {
                resp.getWriter().write(JsonUtil.error("Failed to publish post."));
            }
        } else {
            resp.sendRedirect("feed.html");
        }
    }

    private String extractFileName(Part part) {
        String contentDisp = part.getHeader("content-disposition");
        for (String s : contentDisp.split(";")) {
            if (s.trim().startsWith("filename")) {
                return s.substring(s.indexOf("=") + 2, s.length() - 1);
            }
        }
        return null;
    }
}
