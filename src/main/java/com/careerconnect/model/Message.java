package com.careerconnect.model;

import com.careerconnect.util.JsonUtil;
import java.sql.Timestamp;
import java.text.SimpleDateFormat;

public class Message {
    private int messageId;
    private int senderId;
    private int receiverId;
    private String senderName;
    private String senderAvatar;
    private String content;
    private String image;
    private Timestamp msgDate;
    private int isRead;

    public Message() {}

    public int getMessageId() { return messageId; }
    public void setMessageId(int messageId) { this.messageId = messageId; }

    public int getSenderId() { return senderId; }
    public void setSenderId(int senderId) { this.senderId = senderId; }

    public int getReceiverId() { return receiverId; }
    public void setReceiverId(int receiverId) { this.receiverId = receiverId; }

    public String getSenderName() { return senderName; }
    public void setSenderName(String senderName) { this.senderName = senderName; }

    public String getSenderAvatar() { return senderAvatar; }
    public void setSenderAvatar(String senderAvatar) { this.senderAvatar = senderAvatar; }

    public String getContent() { return content; }
    public void setContent(String content) { this.content = content; }

    public String getImage() { return image; }
    public void setImage(String image) { this.image = image; }

    public Timestamp getMsgDate() { return msgDate; }
    public void setMsgDate(Timestamp msgDate) { this.msgDate = msgDate; }

    public int getIsRead() { return isRead; }
    public void setIsRead(int isRead) { this.isRead = isRead; }

    public String getFormattedTime() {
        if (msgDate == null) return "";
        return new SimpleDateFormat("hh:mm a").format(msgDate);
    }

    public String toJson() {
        return "{" +
                "\"messageId\":" + messageId + "," +
                "\"senderId\":" + senderId + "," +
                "\"receiverId\":" + receiverId + "," +
                "\"senderName\":\"" + JsonUtil.escape(senderName != null ? senderName : "") + "\"," +
                "\"senderAvatar\":\"" + JsonUtil.escape(senderAvatar != null ? senderAvatar : "") + "\"," +
                "\"content\":\"" + JsonUtil.escape(content != null ? content : "") + "\"," +
                "\"image\":\"" + JsonUtil.escape(image != null ? image : "") + "\"," +
                "\"formattedTime\":\"" + JsonUtil.escape(getFormattedTime()) + "\"," +
                "\"isRead\":" + isRead +
                "}";
    }
}
