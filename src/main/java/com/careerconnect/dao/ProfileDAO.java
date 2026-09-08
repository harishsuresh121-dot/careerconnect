package com.careerconnect.dao;

import com.careerconnect.config.DBConnection;
import com.careerconnect.model.Profile;
import com.careerconnect.model.Skill;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.util.ArrayList;
import java.util.List;

public class ProfileDAO {

    public Profile getProfileByUserId(int userId) {
        String sql = "SELECT P.PROFILE_ID, P.USER_ID, P.BIO, P.LOCATION, P.IMAGE, P.BANNER_IMAGE, " +
                     "P.COMPANY, P.EDUCATION, P.PHONE, P.WEBSITE, U.NAME, U.EMAIL, U.HEADLINE " +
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
                Profile profile = new Profile();
                profile.setProfileId(rs.getInt("PROFILE_ID"));
                profile.setUserId(rs.getInt("USER_ID"));
                profile.setName(rs.getString("NAME"));
                profile.setEmail(rs.getString("EMAIL"));
                profile.setHeadline(rs.getString("HEADLINE"));
                profile.setBio(rs.getString("BIO"));
                profile.setLocation(rs.getString("LOCATION"));
                profile.setImage(rs.getString("IMAGE"));
                profile.setBannerImage(rs.getString("BANNER_IMAGE"));
                profile.setCompany(rs.getString("COMPANY"));
                profile.setEducation(rs.getString("EDUCATION"));
                profile.setPhone(rs.getString("PHONE"));
                profile.setWebsite(rs.getString("WEBSITE"));

                // Fetch connection count
                profile.setConnectionCount(getConnectionCount(con, userId));
                // Fetch post count
                profile.setPostCount(getPostCount(con, userId));
                // Fetch skills
                profile.setSkills(getUserSkills(con, userId));

                return profile;
            }
        } catch (Exception e) {
            e.printStackTrace();
        } finally {
            DBConnection.closeQuietly(rs, ps, con);
        }
        return null;
    }

    public boolean updateProfile(int userId, String name, String headline, String bio, String location, String company, String education, String phone, String website) {
        Connection con = null;
        PreparedStatement psUser = null;
        PreparedStatement psProf = null;
        try {
            con = DBConnection.getConnection();
            con.setAutoCommit(false);

            // Update USERS table
            psUser = con.prepareStatement("UPDATE USERS SET NAME = ?, HEADLINE = ? WHERE USER_ID = ?");
            psUser.setString(1, name);
            psUser.setString(2, headline);
            psUser.setInt(3, userId);
            psUser.executeUpdate();

            // Check if profile row exists
            PreparedStatement checkPs = con.prepareStatement("SELECT PROFILE_ID FROM PROFILE WHERE USER_ID = ?");
            checkPs.setInt(1, userId);
            ResultSet rsCheck = checkPs.executeQuery();
            if (rsCheck.next()) {
                psProf = con.prepareStatement("UPDATE PROFILE SET BIO=?, LOCATION=?, COMPANY=?, EDUCATION=?, PHONE=?, WEBSITE=? WHERE USER_ID=?");
                psProf.setString(1, bio);
                psProf.setString(2, location);
                psProf.setString(3, company);
                psProf.setString(4, education);
                psProf.setString(5, phone);
                psProf.setString(6, website);
                psProf.setInt(7, userId);
                psProf.executeUpdate();
            } else {
                psProf = con.prepareStatement("INSERT INTO PROFILE (PROFILE_ID, USER_ID, BIO, LOCATION, COMPANY, EDUCATION, PHONE, WEBSITE) VALUES (PROFILE_SEQ.NEXTVAL, ?, ?, ?, ?, ?, ?, ?)");
                psProf.setInt(1, userId);
                psProf.setString(2, bio);
                psProf.setString(3, location);
                psProf.setString(4, company);
                psProf.setString(5, education);
                psProf.setString(6, phone);
                psProf.setString(7, website);
                psProf.executeUpdate();
            }
            rsCheck.close();
            checkPs.close();

            con.commit();
            return true;
        } catch (Exception e) {
            if (con != null) {
                try { con.rollback(); } catch (Exception ignored) {}
            }
            e.printStackTrace();
            return false;
        } finally {
            DBConnection.closeQuietly(psUser, psProf, con);
        }
    }

    public boolean updateLocation(int userId, String location) {
        Connection con = null;
        PreparedStatement ps = null;
        try {
            con = DBConnection.getConnection();
            ps = con.prepareStatement("UPDATE PROFILE SET LOCATION = ? WHERE USER_ID = ?");
            ps.setString(1, location);
            ps.setInt(2, userId);
            int rows = ps.executeUpdate();
            if (rows == 0) {
                ps.close();
                ps = con.prepareStatement("INSERT INTO PROFILE (PROFILE_ID, USER_ID, LOCATION) VALUES (PROFILE_SEQ.NEXTVAL, ?, ?)");
                ps.setInt(1, userId);
                ps.setString(2, location);
                ps.executeUpdate();
            }
            return true;
        } catch (Exception e) {
            e.printStackTrace();
            return false;
        } finally {
            DBConnection.closeQuietly(ps, con);
        }
    }

    public boolean updateAvatar(int userId, String imageName) {
        String sql = "UPDATE PROFILE SET IMAGE = ? WHERE USER_ID = ?";
        Connection con = null;
        PreparedStatement ps = null;
        try {
            con = DBConnection.getConnection();
            ps = con.prepareStatement(sql);
            ps.setString(1, imageName);
            ps.setInt(2, userId);
            int rows = ps.executeUpdate();
            if (rows == 0) {
                PreparedStatement psIns = con.prepareStatement("INSERT INTO PROFILE (PROFILE_ID, USER_ID, IMAGE) VALUES (PROFILE_SEQ.NEXTVAL, ?, ?)");
                psIns.setInt(1, userId);
                psIns.setString(2, imageName);
                psIns.executeUpdate();
                psIns.close();
            }
            return true;
        } catch (Exception e) {
            e.printStackTrace();
            return false;
        } finally {
            DBConnection.closeQuietly(ps, con);
        }
    }

    public boolean updateBanner(int userId, String bannerName) {
        String sql = "UPDATE PROFILE SET BANNER_IMAGE = ? WHERE USER_ID = ?";
        Connection con = null;
        PreparedStatement ps = null;
        try {
            con = DBConnection.getConnection();
            ps = con.prepareStatement(sql);
            ps.setString(1, bannerName);
            ps.setInt(2, userId);
            int rows = ps.executeUpdate();
            if (rows == 0) {
                PreparedStatement psIns = con.prepareStatement("INSERT INTO PROFILE (PROFILE_ID, USER_ID, BANNER_IMAGE) VALUES (PROFILE_SEQ.NEXTVAL, ?, ?)");
                psIns.setInt(1, userId);
                psIns.setString(2, bannerName);
                psIns.executeUpdate();
                psIns.close();
            }
            return true;
        } catch (Exception e) {
            e.printStackTrace();
            return false;
        } finally {
            DBConnection.closeQuietly(ps, con);
        }
    }

    private int getConnectionCount(Connection con, int userId) {
        String sql = "SELECT COUNT(*) FROM CONNECTIONS WHERE (SENDER_ID = ? OR RECEIVER_ID = ?) AND STATUS = 'ACCEPTED'";
        try (PreparedStatement ps = con.prepareStatement(sql)) {
            ps.setInt(1, userId);
            ps.setInt(2, userId);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) return rs.getInt(1);
            }
        } catch (Exception e) {
            e.printStackTrace();
        }
        return 0;
    }

    private int getPostCount(Connection con, int userId) {
        String sql = "SELECT COUNT(*) FROM POSTS WHERE USER_ID = ?";
        try (PreparedStatement ps = con.prepareStatement(sql)) {
            ps.setInt(1, userId);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) return rs.getInt(1);
            }
        } catch (Exception e) {
            e.printStackTrace();
        }
        return 0;
    }

    private List<Skill> getUserSkills(Connection con, int userId) {
        List<Skill> list = new ArrayList<>();
        String sql = "SELECT S.SKILL_ID, S.SKILL_NAME, US.ENDORSEMENTS " +
                     "FROM USER_SKILLS US " +
                     "JOIN SKILLS S ON US.SKILL_ID = S.SKILL_ID " +
                     "WHERE US.USER_ID = ? ORDER BY US.ENDORSEMENTS DESC";
        try (PreparedStatement ps = con.prepareStatement(sql)) {
            ps.setInt(1, userId);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    list.add(new Skill(rs.getInt("SKILL_ID"), rs.getString("SKILL_NAME"), rs.getInt("ENDORSEMENTS")));
                }
            }
        } catch (Exception e) {
            e.printStackTrace();
        }
        return list;
    }
}
