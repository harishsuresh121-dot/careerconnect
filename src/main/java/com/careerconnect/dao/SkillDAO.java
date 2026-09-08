package com.careerconnect.dao;

import com.careerconnect.config.DBConnection;
import com.careerconnect.model.Skill;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.util.ArrayList;
import java.util.List;

public class SkillDAO {

    public List<Skill> getSkillsByUserId(int userId) {
        List<Skill> list = new ArrayList<>();
        String sql = "SELECT S.SKILL_ID, S.SKILL_NAME, US.ENDORSEMENTS " +
                     "FROM USER_SKILLS US " +
                     "JOIN SKILLS S ON US.SKILL_ID = S.SKILL_ID " +
                     "WHERE US.USER_ID = ? ORDER BY US.ENDORSEMENTS DESC, S.SKILL_NAME ASC";
        Connection con = null;
        PreparedStatement ps = null;
        ResultSet rs = null;
        try {
            con = DBConnection.getConnection();
            ps = con.prepareStatement(sql);
            ps.setInt(1, userId);
            rs = ps.executeQuery();
            while (rs.next()) {
                list.add(new Skill(rs.getInt("SKILL_ID"), rs.getString("SKILL_NAME"), rs.getInt("ENDORSEMENTS")));
            }
        } catch (Exception e) {
            e.printStackTrace();
        } finally {
            DBConnection.closeQuietly(rs, ps, con);
        }
        return list;
    }

    public boolean addSkillToUser(int userId, String skillName) {
        if (skillName == null || skillName.trim().isEmpty()) return false;
        String cleanSkill = skillName.trim();
        Connection con = null;
        try {
            con = DBConnection.getConnection();
            con.setAutoCommit(false);

            int skillId = -1;
            PreparedStatement psFind = con.prepareStatement("SELECT SKILL_ID FROM SKILLS WHERE LOWER(SKILL_NAME) = LOWER(?)");
            psFind.setString(1, cleanSkill);
            ResultSet rsFind = psFind.executeQuery();
            if (rsFind.next()) {
                skillId = rsFind.getInt("SKILL_ID");
            }
            rsFind.close();
            psFind.close();

            if (skillId == -1) {
                PreparedStatement psIns = con.prepareStatement("INSERT INTO SKILLS (SKILL_ID, SKILL_NAME) VALUES (SKILL_SEQ.NEXTVAL, ?)");
                psIns.setString(1, cleanSkill);
                psIns.executeUpdate();
                psIns.close();

                PreparedStatement psGet = con.prepareStatement("SELECT SKILL_ID FROM SKILLS WHERE LOWER(SKILL_NAME) = LOWER(?)");
                psGet.setString(1, cleanSkill);
                ResultSet rsGet = psGet.executeQuery();
                if (rsGet.next()) {
                    skillId = rsGet.getInt("SKILL_ID");
                }
                rsGet.close();
                psGet.close();
            }

            // Check if user already has skill
            PreparedStatement psCheck = con.prepareStatement("SELECT 1 FROM USER_SKILLS WHERE USER_ID = ? AND SKILL_ID = ?");
            psCheck.setInt(1, userId);
            psCheck.setInt(2, skillId);
            ResultSet rsCheck = psCheck.executeQuery();
            boolean has = rsCheck.next();
            rsCheck.close();
            psCheck.close();

            if (!has && skillId > 0) {
                PreparedStatement psLink = con.prepareStatement("INSERT INTO USER_SKILLS (USER_ID, SKILL_ID, ENDORSEMENTS) VALUES (?, ?, 0)");
                psLink.setInt(1, userId);
                psLink.setInt(2, skillId);
                psLink.executeUpdate();
                psLink.close();
            }

            con.commit();
            return true;
        } catch (Exception e) {
            if (con != null) {
                try { con.rollback(); } catch (Exception ignored) {}
            }
            e.printStackTrace();
            return false;
        } finally {
            DBConnection.closeQuietly(con);
        }
    }

    public boolean deleteSkillFromUser(int userId, int skillId) {
        String sql = "DELETE FROM USER_SKILLS WHERE USER_ID = ? AND SKILL_ID = ?";
        Connection con = null;
        PreparedStatement ps = null;
        try {
            con = DBConnection.getConnection();
            ps = con.prepareStatement(sql);
            ps.setInt(1, userId);
            ps.setInt(2, skillId);
            int rows = ps.executeUpdate();
            return rows > 0;
        } catch (Exception e) {
            e.printStackTrace();
            return false;
        } finally {
            DBConnection.closeQuietly(ps, con);
        }
    }

    public boolean endorseSkill(int userId, int skillId) {
        String sql = "UPDATE USER_SKILLS SET ENDORSEMENTS = ENDORSEMENTS + 1 WHERE USER_ID = ? AND SKILL_ID = ?";
        Connection con = null;
        PreparedStatement ps = null;
        try {
            con = DBConnection.getConnection();
            ps = con.prepareStatement(sql);
            ps.setInt(1, userId);
            ps.setInt(2, skillId);
            return ps.executeUpdate() > 0;
        } catch (Exception e) {
            e.printStackTrace();
            return false;
        } finally {
            DBConnection.closeQuietly(ps, con);
        }
    }
}
