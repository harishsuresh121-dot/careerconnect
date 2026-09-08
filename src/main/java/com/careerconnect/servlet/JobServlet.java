package com.careerconnect.servlet;

import com.careerconnect.dao.JobDAO;
import com.careerconnect.model.Job;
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

@WebServlet(urlPatterns = {"/api/jobs/*", "/JobServlet"})
public class JobServlet extends HttpServlet {
    private JobDAO jobDAO = new JobDAO();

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

        if (path.startsWith("/api/")) {
            resp.setContentType("application/json;charset=UTF-8");
            PrintWriter out = resp.getWriter();
            List<Job> jobs = jobDAO.getAllJobs(currentUserId);
            StringBuilder sb = new StringBuilder();
            sb.append("{\"success\":true,\"jobs\":[");
            for (int i = 0; i < jobs.size(); i++) {
                sb.append(jobs.get(i).toJson());
                if (i < jobs.size() - 1) sb.append(",");
            }
            sb.append("]}");
            out.write(sb.toString());
        } else {
            resp.sendRedirect("jobs.html");
        }
    }

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
        String pathInfo = req.getPathInfo();
        HttpSession session = req.getSession(false);
        resp.setContentType("application/json;charset=UTF-8");
        PrintWriter out = resp.getWriter();

        if (session == null || session.getAttribute("userId") == null) {
            out.write(JsonUtil.error("Unauthorized"));
            return;
        }

        int currentUserId = (Integer) session.getAttribute("userId");

        if (pathInfo != null && pathInfo.equals("/create")) {
            String title = req.getParameter("title");
            String company = req.getParameter("company");
            String location = req.getParameter("location");
            String jobType = req.getParameter("jobType");
            String salaryRange = req.getParameter("salaryRange");
            String description = req.getParameter("description");

            if (title == null || company == null || description == null || 
                title.trim().isEmpty() || company.trim().isEmpty() || description.trim().isEmpty()) {
                out.write(JsonUtil.error("Please fill in all required job fields."));
                return;
            }

            boolean ok = jobDAO.createJob(currentUserId, title.trim(), company.trim(), 
                                         location != null ? location.trim() : "Remote", 
                                         jobType != null ? jobType.trim() : "Full-time", 
                                         salaryRange != null ? salaryRange.trim() : "", 
                                         description.trim());
            if (ok) {
                out.write(JsonUtil.success("Job posting created successfully!"));
            } else {
                out.write(JsonUtil.error("Failed to create job posting."));
            }
            return;
        }

        if (pathInfo != null && pathInfo.equals("/apply")) {
            String jobIdParam = req.getParameter("jobId");
            String note = req.getParameter("note");
            if (jobIdParam != null) {
                try {
                    int jobId = Integer.parseInt(jobIdParam.trim());
                    boolean ok = jobDAO.applyJob(jobId, currentUserId, note);
                    if (ok) {
                        out.write(JsonUtil.success("Application submitted successfully!"));
                        return;
                    }
                } catch (Exception ignored) {}
            }
            out.write(JsonUtil.error("Failed to submit application."));
        }
    }
}
