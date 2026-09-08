package com.careerconnect.dao;

import com.careerconnect.config.DBConnection;
import com.careerconnect.model.User;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.List;

public class UserDAO {

    public User authenticate(String email, String password) {
        String sql = "SELECT U.USER_ID, U.NAME, U.EMAIL, U.HEADLINE, U.CREATED_AT, P.IMAGE, P.LOCATION " +
                     "FROM USERS U " +
                     "LEFT JOIN PROFILE P ON U.USER_ID = P.USER_ID " +
                     "WHERE LOWER(U.EMAIL) = LOWER(?) AND U.PASSWORD = ?";
        Connection con = null;
        PreparedStatement ps = null;
        ResultSet rs = null;
        try {
            con = DBConnection.getConnection();
            ps = con.prepareStatement(sql);
            ps.setString(1, email.trim());
            ps.setString(2, password);
            rs = ps.executeQuery();
            if (rs.next()) {
                User user = new User();
                user.setUserId(rs.getInt("USER_ID"));
                user.setName(rs.getString("NAME"));
                user.setEmail(rs.getString("EMAIL"));
                user.setHeadline(rs.getString("HEADLINE"));
                user.setCreatedAt(rs.getTimestamp("CREATED_AT"));
                user.setAvatar(rs.getString("IMAGE"));
                user.setLocation(rs.getString("LOCATION"));
                return user;
            }
        } catch (Exception e) {
            e.printStackTrace();
        } finally {
            DBConnection.closeQuietly(rs, ps, con);
        }
        return null;
    }

    public int register(String name, String email, String password, String headline) {
        String sqlUser = "INSERT INTO USERS (USER_ID, NAME, EMAIL, PASSWORD, HEADLINE, CREATED_AT) " +
                         "VALUES (USER_SEQ.NEXTVAL, ?, ?, ?, ?, CURRENT_TIMESTAMP)";
        String sqlProfile = "INSERT INTO PROFILE (PROFILE_ID, USER_ID, BIO, LOCATION, IMAGE) " +
                            "VALUES (PROFILE_SEQ.NEXTVAL, ?, ?, ?, ?)";
        Connection con = null;
        PreparedStatement psUser = null;
        PreparedStatement psProf = null;
        PreparedStatement psGetId = null;
        ResultSet rs = null;
        try {
            con = DBConnection.getConnection();
            con.setAutoCommit(false);

            psUser = con.prepareStatement(sqlUser);
            psUser.setString(1, name.trim());
            psUser.setString(2, email.trim().toLowerCase());
            psUser.setString(3, password);
            psUser.setString(4, headline != null && !headline.isEmpty() ? headline : "Professional at CareerConnect");
            psUser.executeUpdate();

            // Retrieve the generated user ID
            psGetId = con.prepareStatement("SELECT USER_ID FROM USERS WHERE LOWER(EMAIL) = LOWER(?)");
            psGetId.setString(1, email.trim().toLowerCase());
            rs = psGetId.executeQuery();
            int newUserId = 0;
            if (rs.next()) {
                newUserId = rs.getInt("USER_ID");
            }

            if (newUserId > 0) {
                psProf = con.prepareStatement(sqlProfile);
                psProf.setInt(1, newUserId);
                psProf.setString(2, "Welcome to my professional profile on CareerConnect!");
                psProf.setString(3, "Location not set");
                psProf.setString(4, "default_avatar.png");
                psProf.executeUpdate();
            }

            con.commit();
            return newUserId;
        } catch (Exception e) {
            if (con != null) {
                try { con.rollback(); } catch (Exception ignored) {}
            }
            e.printStackTrace();
            return -1;
        } finally {
            DBConnection.closeQuietly(rs, psGetId, psUser, psProf, con);
        }
    }

    public User findById(int userId) {
        String sql = "SELECT U.USER_ID, U.NAME, U.EMAIL, U.HEADLINE, U.CREATED_AT, P.IMAGE, P.LOCATION " +
                     "FROM USERS U " +
                     "LEFT JOIN PROFILE P ON U.USER_ID = P.USER_ID " +
                     "WHERE U.USER_ID = ?";
        Connection con = null;
        PreparedStatement ps = null;
        ResultSet rs = null;
        try {
            con = DBConnection.getConnection();
            ps = con.prepareStatement(sql);
            ps.setInt(1, userId);
            rs = ps.executeQuery();
            if (rs.next()) {
                User user = new User();
                user.setUserId(rs.getInt("USER_ID"));
                user.setName(rs.getString("NAME"));
                user.setEmail(rs.getString("EMAIL"));
                user.setHeadline(rs.getString("HEADLINE"));
                user.setCreatedAt(rs.getTimestamp("CREATED_AT"));
                user.setAvatar(rs.getString("IMAGE"));
                user.setLocation(rs.getString("LOCATION"));
                return user;
            }
        } catch (Exception e) {
            e.printStackTrace();
        } finally {
            DBConnection.closeQuietly(rs, ps, con);
        }
        return null;
    }

    public List<User> searchUsers(String query, int currentUserId) {
        List<User> list = new ArrayList<>();
        String sql = "SELECT U.USER_ID, U.NAME, U.EMAIL, U.HEADLINE, P.IMAGE, P.LOCATION " +
                     "FROM USERS U " +
                     "LEFT JOIN PROFILE P ON U.USER_ID = P.USER_ID " +
                     "WHERE U.USER_ID != ? AND (" +
                     "  LOWER(U.NAME) LIKE LOWER(?) OR " +
                     "  LOWER(U.HEADLINE) LIKE LOWER(?) OR " +
                     "  LOWER(P.LOCATION) LIKE LOWER(?)" +
                     ") ORDER BY U.NAME ASC";
        Connection con = null;
        PreparedStatement ps = null;
        ResultSet rs = null;
        try {
            con = DBConnection.getConnection();
            ps = con.prepareStatement(sql);
            ps.setInt(1, currentUserId);
            String q = "%" + (query != null ? query.trim() : "") + "%";
            ps.setString(2, q);
            ps.setString(3, q);
            ps.setString(4, q);
            rs = ps.executeQuery();
            while (rs.next()) {
                User user = new User();
                user.setUserId(rs.getInt("USER_ID"));
                user.setName(rs.getString("NAME"));
                user.setEmail(rs.getString("EMAIL"));
                user.setHeadline(rs.getString("HEADLINE"));
                user.setAvatar(rs.getString("IMAGE"));
                user.setLocation(rs.getString("LOCATION"));
                list.add(user);
            }
        } catch (Exception e) {
            e.printStackTrace();
        } finally {
            DBConnection.closeQuietly(rs, ps, con);
        }
        return list;
    }

    public List<User> getRecommendations(int currentUserId, int limit) {
        List<User> list = new ArrayList<>();
        String sql = "SELECT U.USER_ID, U.NAME, U.EMAIL, U.HEADLINE, P.IMAGE, P.LOCATION " +
                     "FROM USERS U " +
                     "LEFT JOIN PROFILE P ON U.USER_ID = P.USER_ID " +
                     "WHERE U.USER_ID != ? AND U.USER_ID NOT IN (" +
                     "  SELECT CASE WHEN SENDER_ID = ? THEN RECEIVER_ID ELSE SENDER_ID END " +
                     "  FROM CONNECTIONS WHERE SENDER_ID = ? OR RECEIVER_ID = ?" +
                     ")";
        Connection con = null;
        PreparedStatement ps = null;
        ResultSet rs = null;
        try {
            con = DBConnection.getConnection();
            ps = con.prepareStatement(sql);
            ps.setInt(1, currentUserId);
            ps.setInt(2, currentUserId);
            ps.setInt(3, currentUserId);
            ps.setInt(4, currentUserId);
            rs = ps.executeQuery();
            int count = 0;
            while (rs.next() && count < limit) {
                User user = new User();
                user.setUserId(rs.getInt("USER_ID"));
                user.setName(rs.getString("NAME"));
                user.setEmail(rs.getString("EMAIL"));
                user.setHeadline(rs.getString("HEADLINE"));
                user.setAvatar(rs.getString("IMAGE"));
                user.setLocation(rs.getString("LOCATION"));
                list.add(user);
                count++;
            }
        } catch (Exception e) {
            e.printStackTrace();
        } finally {
            DBConnection.closeQuietly(rs, ps, con);
        }
        return list;
    }
}
