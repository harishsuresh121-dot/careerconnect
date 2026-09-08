package com.careerconnect.dao;

import com.careerconnect.config.DBConnection;
import com.careerconnect.model.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.util.ArrayList;
import java.util.List;

public class ConnectionDAO {

    public String getConnectionStatus(int userA, int userB) {
        String sql = "SELECT STATUS, SENDER_ID FROM CONNECTIONS WHERE (SENDER_ID = ? AND RECEIVER_ID = ?) OR (SENDER_ID = ? AND RECEIVER_ID = ?)";
        java.sql.Connection con = null;
        PreparedStatement ps = null;
        ResultSet rs = null;
        try {
            con = DBConnection.getConnection();
            ps = con.prepareStatement(sql);
            ps.setInt(1, userA);
            ps.setInt(2, userB);
            ps.setInt(3, userB);
            ps.setInt(4, userA);
            rs = ps.executeQuery();
            if (rs.next()) {
                String status = rs.getString("STATUS");
                int sender = rs.getInt("SENDER_ID");
                if ("PENDING".equalsIgnoreCase(status)) {
                    return sender == userA ? "SENT" : "RECEIVED";
                }
                return status;
            }
        } catch (Exception e) {
            e.printStackTrace();
        } finally {
            DBConnection.closeQuietly(rs, ps, con);
        }
        return "NONE";
    }

    public boolean sendRequest(int senderId, int receiverId) {
        if (senderId == receiverId) return false;
        String sql = "INSERT INTO CONNECTIONS (CONNECTION_ID, SENDER_ID, RECEIVER_ID, STATUS, CREATED_AT) " +
                     "VALUES (CONNECTION_SEQ.NEXTVAL, ?, ?, 'PENDING', CURRENT_TIMESTAMP)";
        java.sql.Connection con = null;
        PreparedStatement ps = null;
        try {
            con = DBConnection.getConnection();
            ps = con.prepareStatement(sql);
            ps.setInt(1, senderId);
            ps.setInt(2, receiverId);
            return ps.executeUpdate() > 0;
        } catch (Exception e) {
            e.printStackTrace();
            return false;
        } finally {
            DBConnection.closeQuietly(ps, con);
        }
    }

    public boolean acceptRequest(int connectionId, int currentUserId) {
        String sql = "UPDATE CONNECTIONS SET STATUS = 'ACCEPTED' WHERE CONNECTION_ID = ? AND RECEIVER_ID = ?";
        java.sql.Connection con = null;
        PreparedStatement ps = null;
        try {
            con = DBConnection.getConnection();
            ps = con.prepareStatement(sql);
            ps.setInt(1, connectionId);
            ps.setInt(2, currentUserId);
            return ps.executeUpdate() > 0;
        } catch (Exception e) {
            e.printStackTrace();
            return false;
        } finally {
            DBConnection.closeQuietly(ps, con);
        }
    }

    public boolean rejectOrWithdraw(int connectionId, int currentUserId) {
        String sql = "DELETE FROM CONNECTIONS WHERE CONNECTION_ID = ? AND (SENDER_ID = ? OR RECEIVER_ID = ?)";
        java.sql.Connection con = null;
        PreparedStatement ps = null;
        try {
            con = DBConnection.getConnection();
            ps = con.prepareStatement(sql);
            ps.setInt(1, connectionId);
            ps.setInt(2, currentUserId);
            ps.setInt(3, currentUserId);
            return ps.executeUpdate() > 0;
        } catch (Exception e) {
            e.printStackTrace();
            return false;
        } finally {
            DBConnection.closeQuietly(ps, con);
        }
    }

    public List<Connection> getPendingInvitations(int userId) {
        List<Connection> list = new ArrayList<>();
        String sql = "SELECT C.CONNECTION_ID, C.SENDER_ID, C.RECEIVER_ID, C.STATUS, C.CREATED_AT, " +
                     "U.NAME, U.HEADLINE, P.IMAGE " +
                     "FROM CONNECTIONS C " +
                     "JOIN USERS U ON C.SENDER_ID = U.USER_ID " +
                     "LEFT JOIN PROFILE P ON U.USER_ID = P.USER_ID " +
                     "WHERE C.RECEIVER_ID = ? AND C.STATUS = 'PENDING' " +
                     "ORDER BY C.CREATED_AT DESC";
        java.sql.Connection con = null;
        PreparedStatement ps = null;
        ResultSet rs = null;
        try {
            con = DBConnection.getConnection();
            ps = con.prepareStatement(sql);
            ps.setInt(1, userId);
            rs = ps.executeQuery();
            while (rs.next()) {
                Connection c = new Connection();
                c.setConnectionId(rs.getInt("CONNECTION_ID"));
                c.setSenderId(rs.getInt("SENDER_ID"));
                c.setReceiverId(rs.getInt("RECEIVER_ID"));
                c.setStatus(rs.getString("STATUS"));
                c.setCreatedAt(rs.getTimestamp("CREATED_AT"));
                c.setOtherUserId(rs.getInt("SENDER_ID"));
                c.setOtherUserName(rs.getString("NAME"));
                c.setOtherUserHeadline(rs.getString("HEADLINE"));
                c.setOtherUserAvatar(rs.getString("IMAGE"));
                list.add(c);
            }
        } catch (Exception e) {
            e.printStackTrace();
        } finally {
            DBConnection.closeQuietly(rs, ps, con);
        }
        return list;
    }

    public List<Connection> getAcceptedConnections(int userId) {
        List<Connection> list = new ArrayList<>();
        String sql = "SELECT C.CONNECTION_ID, C.SENDER_ID, C.RECEIVER_ID, C.STATUS, C.CREATED_AT, " +
                     "U.USER_ID AS OTHER_ID, U.NAME, U.HEADLINE, P.IMAGE " +
                     "FROM CONNECTIONS C " +
                     "JOIN USERS U ON (CASE WHEN C.SENDER_ID = ? THEN C.RECEIVER_ID ELSE C.SENDER_ID END) = U.USER_ID " +
                     "LEFT JOIN PROFILE P ON U.USER_ID = P.USER_ID " +
                     "WHERE (C.SENDER_ID = ? OR C.RECEIVER_ID = ?) AND C.STATUS = 'ACCEPTED' " +
                     "ORDER BY U.NAME ASC";
        java.sql.Connection con = null;
        PreparedStatement ps = null;
        ResultSet rs = null;
        try {
            con = DBConnection.getConnection();
            ps = con.prepareStatement(sql);
            ps.setInt(1, userId);
            ps.setInt(2, userId);
            ps.setInt(3, userId);
            rs = ps.executeQuery();
            while (rs.next()) {
                Connection c = new Connection();
                c.setConnectionId(rs.getInt("CONNECTION_ID"));
                c.setSenderId(rs.getInt("SENDER_ID"));
                c.setReceiverId(rs.getInt("RECEIVER_ID"));
                c.setStatus(rs.getString("STATUS"));
                c.setCreatedAt(rs.getTimestamp("CREATED_AT"));
                c.setOtherUserId(rs.getInt("OTHER_ID"));
                c.setOtherUserName(rs.getString("NAME"));
                c.setOtherUserHeadline(rs.getString("HEADLINE"));
                c.setOtherUserAvatar(rs.getString("IMAGE"));
                list.add(c);
            }
        } catch (Exception e) {
            e.printStackTrace();
        } finally {
            DBConnection.closeQuietly(rs, ps, con);
        }
        return list;
    }
}
