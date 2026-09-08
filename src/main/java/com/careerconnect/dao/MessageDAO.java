package com.careerconnect.dao;

import com.careerconnect.config.DBConnection;
import com.careerconnect.model.Message;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.util.ArrayList;
import java.util.List;

public class MessageDAO {

    public List<Message> getChatThread(int userA, int userB) {
        List<Message> list = new ArrayList<>();
        String sql = "SELECT M.MESSAGE_ID, M.SENDER_ID, M.RECEIVER_ID, M.CONTENT, M.IMAGE, M.MSG_DATE, M.IS_READ, " +
                     "U.NAME AS SENDER_NAME, PR.IMAGE AS SENDER_AVATAR " +
                     "FROM MESSAGES M " +
                     "JOIN USERS U ON M.SENDER_ID = U.USER_ID " +
                     "LEFT JOIN PROFILE PR ON M.SENDER_ID = PR.USER_ID " +
                     "WHERE (M.SENDER_ID = ? AND M.RECEIVER_ID = ?) OR (M.SENDER_ID = ? AND M.RECEIVER_ID = ?) " +
                     "ORDER BY M.MSG_DATE ASC";
        Connection con = null;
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
            while (rs.next()) {
                Message msg = new Message();
                msg.setMessageId(rs.getInt("MESSAGE_ID"));
                msg.setSenderId(rs.getInt("SENDER_ID"));
                msg.setReceiverId(rs.getInt("RECEIVER_ID"));
                msg.setContent(rs.getString("CONTENT"));
                msg.setImage(rs.getString("IMAGE"));
                msg.setMsgDate(rs.getTimestamp("MSG_DATE"));
                msg.setIsRead(rs.getInt("IS_READ"));
                msg.setSenderName(rs.getString("SENDER_NAME"));
                msg.setSenderAvatar(rs.getString("SENDER_AVATAR"));
                list.add(msg);
            }

            // Mark unread messages as read
            PreparedStatement psRead = con.prepareStatement("UPDATE MESSAGES SET IS_READ = 1 WHERE RECEIVER_ID = ? AND SENDER_ID = ?");
            psRead.setInt(1, userA);
            psRead.setInt(2, userB);
            psRead.executeUpdate();
            psRead.close();

        } catch (Exception e) {
            e.printStackTrace();
        } finally {
            DBConnection.closeQuietly(rs, ps, con);
        }
        return list;
    }

    public boolean sendMessage(int senderId, int receiverId, String content, String image) {
        String sql = "INSERT INTO MESSAGES (MESSAGE_ID, SENDER_ID, RECEIVER_ID, CONTENT, IMAGE, MSG_DATE, IS_READ) " +
                     "VALUES (MESSAGE_SEQ.NEXTVAL, ?, ?, ?, ?, CURRENT_TIMESTAMP, 0)";
        Connection con = null;
        PreparedStatement ps = null;
        try {
            con = DBConnection.getConnection();
            ps = con.prepareStatement(sql);
            ps.setInt(1, senderId);
            ps.setInt(2, receiverId);
            ps.setString(3, content != null ? content : "");
            ps.setString(4, image);
            return ps.executeUpdate() > 0;
        } catch (Exception e) {
            e.printStackTrace();
            return false;
        } finally {
            DBConnection.closeQuietly(ps, con);
        }
    }

    public boolean deleteMessage(int messageId, int currentUserId) {
        String sql = "DELETE FROM MESSAGES WHERE MESSAGE_ID = ? AND SENDER_ID = ?";
        Connection con = null;
        PreparedStatement ps = null;
        try {
            con = DBConnection.getConnection();
            ps = con.prepareStatement(sql);
            ps.setInt(1, messageId);
            ps.setInt(2, currentUserId);
            return ps.executeUpdate() > 0;
        } catch (Exception e) {
            e.printStackTrace();
            return false;
        } finally {
            DBConnection.closeQuietly(ps, con);
        }
    }
}
