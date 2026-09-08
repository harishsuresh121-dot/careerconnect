package com.careerconnect.servlet;

import com.careerconnect.dao.MessageDAO;
import com.careerconnect.dao.UserDAO;
import com.careerconnect.model.Message;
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
import java.util.List;

@WebServlet(urlPatterns = {
    "/api/messages/*",
    "/ChatServlet",
    "/ViewMessagesServlet",
    "/ViewMessageServlet",
    "/MessageServlet",
    "/MessageUserServlet",
    "/DeleteMessageServlet"
})
@MultipartConfig(fileSizeThreshold = 1024 * 1024 * 2, maxFileSize = 1024 * 1024 * 10, maxRequestSize = 1024 * 1024 * 20)
public class MessageServlet extends HttpServlet {
    private MessageDAO messageDAO = new MessageDAO();
    private UserDAO userDAO = new UserDAO();

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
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
        resp.setContentType("application/json;charset=UTF-8");
        PrintWriter out = resp.getWriter();

        // 1. Thread messages endpoint
        if (pathInfo != null && pathInfo.equals("/thread")) {
            String receiverParam = req.getParameter("receiverId");
            if (receiverParam != null) {
                try {
                    int receiverId = Integer.parseInt(receiverParam.trim());
                    List<Message> msgs = messageDAO.getChatThread(currentUserId, receiverId);
                    User receiver = userDAO.findById(receiverId);
                    
                    StringBuilder sb = new StringBuilder();
                    sb.append("{\"success\":true,");
                    sb.append("\"receiver\":").append(receiver != null ? receiver.toJson() : "null").append(",");
                    sb.append("\"messages\":[");
                    for (int i = 0; i < msgs.size(); i++) {
                        sb.append(msgs.get(i).toJson());
                        if (i < msgs.size() - 1) sb.append(",");
                    }
                    sb.append("]}");
                    out.write(sb.toString());
                    return;
                } catch (Exception ignored) {}
            }
            out.write(JsonUtil.error("Invalid receiver ID"));
            return;
        }

        // Redirect traditional servlets to modern messages UI
        String receiverParam = req.getParameter("receiverId");
        if (receiverParam != null) {
            resp.sendRedirect("messages.html?receiverId=" + receiverParam);
        } else {
            resp.sendRedirect("messages.html");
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

        // Handle Delete Message
        if ("/DeleteMessageServlet".equals(path) || (pathInfo != null && pathInfo.equals("/delete"))) {
            String msgIdParam = req.getParameter("msgId");
            if (msgIdParam == null) msgIdParam = req.getParameter("messageId");
            if (msgIdParam != null) {
                try {
                    int msgId = Integer.parseInt(msgIdParam.trim());
                    messageDAO.deleteMessage(msgId, currentUserId);
                } catch (Exception ignored) {}
            }
            if (path.startsWith("/api/")) {
                resp.setContentType("application/json");
                resp.getWriter().write(JsonUtil.success("Message deleted"));
            } else {
                String rid = req.getParameter("rid");
                resp.sendRedirect("messages.html" + (rid != null ? "?receiverId=" + rid : ""));
            }
            return;
        }

        // Handle Send Message
        String receiverParam = req.getParameter("receiverId");
        if (receiverParam == null) receiverParam = req.getParameter("receiver");
        String content = req.getParameter("content");
        if (content == null) content = req.getParameter("msg");
        if (content == null) content = req.getParameter("message");

        String savedImage = null;
        try {
            Part filePart = req.getPart("photo");
            if (filePart == null) filePart = req.getPart("image");
            if (filePart != null && filePart.getSize() > 0) {
                String fileName = extractFileName(filePart);
                if (fileName != null && !fileName.isEmpty()) {
                    savedImage = System.currentTimeMillis() + "_" + fileName;
                    String uploadPath = req.getServletContext().getRealPath("") + File.separator + "chat_images";
                    File dir = new File(uploadPath);
                    if (!dir.exists()) dir.mkdirs();
                    filePart.write(uploadPath + File.separator + savedImage);
                }
            }
        } catch (Exception ignored) {}

        if (receiverParam != null && ((content != null && !content.trim().isEmpty()) || savedImage != null)) {
            try {
                int receiverId = Integer.parseInt(receiverParam.trim());
                boolean ok = messageDAO.sendMessage(currentUserId, receiverId, content != null ? content.trim() : "", savedImage);
                if (path.startsWith("/api/")) {
                    resp.setContentType("application/json;charset=UTF-8");
                    if (ok) {
                        resp.getWriter().write(JsonUtil.success("Message sent"));
                    } else {
                        resp.getWriter().write(JsonUtil.error("Failed to send message"));
                    }
                } else {
                    resp.sendRedirect("messages.html?receiverId=" + receiverId);
                }
                return;
            } catch (Exception ignored) {}
        }

        if (path.startsWith("/api/")) {
            resp.setContentType("application/json");
            resp.getWriter().write(JsonUtil.error("Message content and receiver are required"));
        } else {
            resp.sendRedirect("messages.html");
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
