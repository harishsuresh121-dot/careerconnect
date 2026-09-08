package com.careerconnect.model;

import com.careerconnect.util.JsonUtil;
import java.sql.Timestamp;

public class Connection {
    private int connectionId;
    private int senderId;
    private int receiverId;
    private String status;
    private Timestamp createdAt;
    private String otherUserName;
    private String otherUserHeadline;
    private String otherUserAvatar;
    private int otherUserId;

    public Connection() {}

    public int getConnectionId() { return connectionId; }
    public void setConnectionId(int connectionId) { this.connectionId = connectionId; }

    public int getSenderId() { return senderId; }
    public void setSenderId(int senderId) { this.senderId = senderId; }

    public int getReceiverId() { return receiverId; }
    public void setReceiverId(int receiverId) { this.receiverId = receiverId; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public Timestamp getCreatedAt() { return createdAt; }
    public void setCreatedAt(Timestamp createdAt) { this.createdAt = createdAt; }

    public String getOtherUserName() { return otherUserName; }
    public void setOtherUserName(String otherUserName) { this.otherUserName = otherUserName; }

    public String getOtherUserHeadline() { return otherUserHeadline; }
    public void setOtherUserHeadline(String otherUserHeadline) { this.otherUserHeadline = otherUserHeadline; }

    public String getOtherUserAvatar() { return otherUserAvatar; }
    public void setOtherUserAvatar(String otherUserAvatar) { this.otherUserAvatar = otherUserAvatar; }

    public int getOtherUserId() { return otherUserId; }
    public void setOtherUserId(int otherUserId) { this.otherUserId = otherUserId; }

    public String toJson() {
        return "{" +
                "\"connectionId\":" + connectionId + "," +
                "\"senderId\":" + senderId + "," +
                "\"receiverId\":" + receiverId + "," +
                "\"status\":\"" + JsonUtil.escape(status) + "\"," +
                "\"otherUserId\":" + otherUserId + "," +
                "\"otherUserName\":\"" + JsonUtil.escape(otherUserName != null ? otherUserName : "") + "\"," +
                "\"otherUserHeadline\":\"" + JsonUtil.escape(otherUserHeadline != null ? otherUserHeadline : "") + "\"," +
                "\"otherUserAvatar\":\"" + JsonUtil.escape(otherUserAvatar != null ? otherUserAvatar : "") + "\"" +
                "}";
    }
}
