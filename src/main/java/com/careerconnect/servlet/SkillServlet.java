package com.careerconnect.servlet;

import com.careerconnect.dao.SkillDAO;
import com.careerconnect.model.Skill;
import com.careerconnect.util.JsonUtil;

import javax.servlet.ServletException;
import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import javax.servlet.http.HttpSession;
import java.io.IOException;
import java.io.PrintWriter;
import java.util.List;

@WebServlet(urlPatterns = {
    "/api/skills/*",
    "/AddSkillServlet",
    "/DeleteSkillServlet",
    "/ViewSkillsServlet"
})
public class SkillServlet extends HttpServlet {
    private SkillDAO skillDAO = new SkillDAO();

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
        String userParam = req.getParameter("userId");
        int targetUserId = (userParam != null && !userParam.trim().isEmpty()) ? Integer.parseInt(userParam.trim()) : currentUserId;

        if (path.startsWith("/api/")) {
            resp.setContentType("application/json;charset=UTF-8");
            PrintWriter out = resp.getWriter();
            List<Skill> skills = skillDAO.getSkillsByUserId(targetUserId);
            StringBuilder sb = new StringBuilder();
            sb.append("{\"success\":true,\"skills\":[");
            for (int i = 0; i < skills.size(); i++) {
                sb.append(skills.get(i).toJson());
                if (i < skills.size() - 1) sb.append(",");
            }
            sb.append("]}");
            out.write(sb.toString());
        } else {
            resp.sendRedirect("profile.html#skills");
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
        resp.setContentType("application/json;charset=UTF-8");
        PrintWriter out = resp.getWriter();

        // 1. Add Skill
        if ("/AddSkillServlet".equals(path) || (pathInfo != null && pathInfo.equals("/add"))) {
            String skill = req.getParameter("skill");
            if (skill == null) skill = req.getParameter("skillName");
            if (skill != null && !skill.trim().isEmpty()) {
                boolean ok = skillDAO.addSkillToUser(currentUserId, skill.trim());
                if (path.startsWith("/api/")) {
                    if (ok) {
                        out.write(JsonUtil.success("Skill added successfully!"));
                    } else {
                        out.write(JsonUtil.error("Failed to add skill."));
                    }
                } else {
                    resp.sendRedirect("profile.html");
                }
                return;
            }
            if (path.startsWith("/api/")) {
                out.write(JsonUtil.error("Skill name cannot be empty"));
            } else {
                resp.sendRedirect("profile.html");
            }
            return;
        }

        // 2. Delete Skill
        if ("/DeleteSkillServlet".equals(path) || (pathInfo != null && pathInfo.equals("/delete"))) {
            String skillIdParam = req.getParameter("skillId");
            if (skillIdParam != null) {
                try {
                    int skillId = Integer.parseInt(skillIdParam.trim());
                    skillDAO.deleteSkillFromUser(currentUserId, skillId);
                } catch (Exception ignored) {}
            }
            if (path.startsWith("/api/")) {
                out.write(JsonUtil.success("Skill deleted"));
            } else {
                resp.sendRedirect("profile.html");
            }
            return;
        }

        // 3. Endorse Skill
        if (pathInfo != null && pathInfo.equals("/endorse")) {
            String userParam = req.getParameter("userId");
            String skillParam = req.getParameter("skillId");
            if (userParam != null && skillParam != null) {
                try {
                    int targetUserId = Integer.parseInt(userParam.trim());
                    int skillId = Integer.parseInt(skillParam.trim());
                    boolean ok = skillDAO.endorseSkill(targetUserId, skillId);
                    if (ok) {
                        out.write(JsonUtil.success("Skill endorsed!"));
                        return;
                    }
                } catch (Exception ignored) {}
            }
            out.write(JsonUtil.error("Failed to endorse skill"));
        }
    }
}
