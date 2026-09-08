package com.careerconnect.servlet;

import com.careerconnect.dao.PostDAO;
import com.careerconnect.util.JsonUtil;

import javax.servlet.ServletException;
import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import javax.servlet.http.HttpSession;
import java.io.IOException;

@WebServlet(urlPatterns = {"/api/posts/like", "/api/posts/comment"})
public class LikeCommentServlet extends HttpServlet {
    private PostDAO postDAO = new PostDAO();

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
        HttpSession session = req.getSession(false);
        resp.setContentType("application/json;charset=UTF-8");

        if (session == null || session.getAttribute("userId") == null) {
            resp.getWriter().write(JsonUtil.error("Unauthorized"));
            return;
        }

        int userId = (Integer) session.getAttribute("userId");
        String path = req.getServletPath();

        if ("/api/posts/like".equals(path)) {
            String postIdParam = req.getParameter("postId");
            if (postIdParam != null) {
                try {
                    int postId = Integer.parseInt(postIdParam.trim());
                    boolean liked = postDAO.toggleLike(postId, userId);
                    resp.getWriter().write("{\"success\":true,\"liked\":" + liked + "}");
                    return;
                } catch (Exception e) {
                    e.printStackTrace();
                }
            }
            resp.getWriter().write(JsonUtil.error("Invalid post ID"));
            return;
        }

        if ("/api/posts/comment".equals(path)) {
            String postIdParam = req.getParameter("postId");
            String commentText = req.getParameter("commentText");

            if (postIdParam != null && commentText != null && !commentText.trim().isEmpty()) {
                try {
                    int postId = Integer.parseInt(postIdParam.trim());
                    boolean ok = postDAO.addComment(postId, userId, commentText.trim());
                    if (ok) {
                        resp.getWriter().write(JsonUtil.success("Comment added"));
                        return;
                    }
                } catch (Exception e) {
                    e.printStackTrace();
                }
            }
            resp.getWriter().write(JsonUtil.error("Failed to add comment"));
        }
    }
}
