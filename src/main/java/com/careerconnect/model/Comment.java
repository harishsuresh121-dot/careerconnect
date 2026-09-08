package com.careerconnect.model;

import com.careerconnect.util.JsonUtil;
import java.sql.Timestamp;
import java.text.SimpleDateFormat;

public class Comment {
    private int commentId;
    private int postId;
    private int userId;
    private String authorName;
    private String authorHeadline;
    private String authorAvatar;
    private String commentText;
    private Timestamp createdAt;

    public Comment() {}

    public int getCommentId() { return commentId; }
    public void setCommentId(int commentId) { this.commentId = commentId; }

    public int getPostId() { return postId; }
    public void setPostId(int postId) { this.postId = postId; }

    public int getUserId() { return userId; }
    public void setUserId(int userId) { this.userId = userId; }

    public String getAuthorName() { return authorName; }
    public void setAuthorName(String authorName) { this.authorName = authorName; }

    public String getAuthorHeadline() { return authorHeadline; }
    public void setAuthorHeadline(String authorHeadline) { this.authorHeadline = authorHeadline; }

    public String getAuthorAvatar() { return authorAvatar; }
    public void setAuthorAvatar(String authorAvatar) { this.authorAvatar = authorAvatar; }

    public String getCommentText() { return commentText; }
    public void setCommentText(String commentText) { this.commentText = commentText; }

    public Timestamp getCreatedAt() { return createdAt; }
    public void setCreatedAt(Timestamp createdAt) { this.createdAt = createdAt; }

    public String getFormattedDate() {
        if (createdAt == null) return "";
        long diff = System.currentTimeMillis() - createdAt.getTime();
        long minutes = diff / (60 * 1000);
        long hours = diff / (60 * 60 * 1000);
        long days = diff / (24 * 60 * 60 * 1000);

        if (minutes < 1) return "Just now";
        if (minutes < 60) return minutes + "m ago";
        if (hours < 24) return hours + "h ago";
        if (days < 7) return days + "d ago";
        return new SimpleDateFormat("MMM dd, yyyy").format(createdAt);
    }

    public String toJson() {
        return "{" +
                "\"commentId\":" + commentId + "," +
                "\"postId\":" + postId + "," +
                "\"userId\":" + userId + "," +
                "\"authorName\":\"" + JsonUtil.escape(authorName != null ? authorName : "") + "\"," +
                "\"authorHeadline\":\"" + JsonUtil.escape(authorHeadline != null ? authorHeadline : "") + "\"," +
                "\"authorAvatar\":\"" + JsonUtil.escape(authorAvatar != null ? authorAvatar : "") + "\"," +
                "\"commentText\":\"" + JsonUtil.escape(commentText != null ? commentText : "") + "\"," +
                "\"formattedDate\":\"" + JsonUtil.escape(getFormattedDate()) + "\"" +
                "}";
    }
}
