package com.careerconnect.dao;

import com.careerconnect.config.DBConnection;
import com.careerconnect.model.Job;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.util.ArrayList;
import java.util.List;

public class JobDAO {

    public List<Job> getAllJobs(int currentUserId) {
        List<Job> list = new ArrayList<>();
        String sql = "SELECT J.JOB_ID, J.POSTER_ID, J.TITLE, J.COMPANY, J.LOCATION, J.JOB_TYPE, J.SALARY_RANGE, " +
                     "J.DESCRIPTION, J.POSTED_DATE, U.NAME AS POSTER_NAME, " +
                     "(SELECT COUNT(*) FROM JOB_APPLICATIONS JA WHERE JA.JOB_ID = J.JOB_ID AND JA.USER_ID = ?) AS APPLIED " +
                     "FROM JOBS J " +
                     "JOIN USERS U ON J.POSTER_ID = U.USER_ID " +
                     "ORDER BY J.POSTED_DATE DESC";
        Connection con = null;
        PreparedStatement ps = null;
        ResultSet rs = null;
        try {
            con = DBConnection.getConnection();
            ps = con.prepareStatement(sql);
            ps.setInt(1, currentUserId);
            rs = ps.executeQuery();
            while (rs.next()) {
                Job job = new Job();
                job.setJobId(rs.getInt("JOB_ID"));
                job.setPosterId(rs.getInt("POSTER_ID"));
                job.setTitle(rs.getString("TITLE"));
                job.setCompany(rs.getString("COMPANY"));
                job.setLocation(rs.getString("LOCATION"));
                job.setJobType(rs.getString("JOB_TYPE"));
                job.setSalaryRange(rs.getString("SALARY_RANGE"));
                job.setDescription(rs.getString("DESCRIPTION"));
                job.setPostedDate(rs.getTimestamp("POSTED_DATE"));
                job.setPosterName(rs.getString("POSTER_NAME"));
                job.setApplied(rs.getInt("APPLIED") > 0);
                list.add(job);
            }
        } catch (Exception e) {
            e.printStackTrace();
        } finally {
            DBConnection.closeQuietly(rs, ps, con);
        }
        return list;
    }

    public boolean createJob(int posterId, String title, String company, String location, String jobType, String salaryRange, String description) {
        String sql = "INSERT INTO JOBS (JOB_ID, POSTER_ID, TITLE, COMPANY, LOCATION, JOB_TYPE, SALARY_RANGE, DESCRIPTION, POSTED_DATE) " +
                     "VALUES (JOB_SEQ.NEXTVAL, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)";
        Connection con = null;
        PreparedStatement ps = null;
        try {
            con = DBConnection.getConnection();
            ps = con.prepareStatement(sql);
            ps.setInt(1, posterId);
            ps.setString(2, title);
            ps.setString(3, company);
            ps.setString(4, location);
            ps.setString(5, jobType);
            ps.setString(6, salaryRange);
            ps.setString(7, description);
            return ps.executeUpdate() > 0;
        } catch (Exception e) {
            e.printStackTrace();
            return false;
        } finally {
            DBConnection.closeQuietly(ps, con);
        }
    }

    public boolean applyJob(int jobId, int userId, String note) {
        String sql = "INSERT INTO JOB_APPLICATIONS (APP_ID, JOB_ID, USER_ID, RESUME_NOTE, APPLIED_DATE, STATUS) " +
                     "VALUES (APP_SEQ.NEXTVAL, ?, ?, ?, CURRENT_TIMESTAMP, 'Under Review')";
        Connection con = null;
        PreparedStatement ps = null;
        try {
            con = DBConnection.getConnection();
            ps = con.prepareStatement(sql);
            ps.setInt(1, jobId);
            ps.setInt(2, userId);
            ps.setString(3, note != null ? note : "Applied via CareerConnect Easy Apply");
            return ps.executeUpdate() > 0;
        } catch (Exception e) {
            e.printStackTrace();
            return false;
        } finally {
            DBConnection.closeQuietly(ps, con);
        }
    }
}
