package com.careerconnect.model;

import com.careerconnect.util.JsonUtil;
import java.sql.Timestamp;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.List;

public class Post {
    private int postId;
    private int userId;
    private String authorName;
    private String authorHeadline;
    private String authorAvatar;
    private String content;
    private String image;
    private String fileUrl;
    private Timestamp postDate;
    private int likesCount;
    private boolean likedByCurrentUser;
    private List<Comment> comments = new ArrayList<>();

    public Post() {}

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

    public String getContent() { return content; }
    public void setContent(String content) { this.content = content; }

    public String getImage() { return image; }
    public void setImage(String image) { this.image = image; }

    public String getFileUrl() { return fileUrl; }
    public void setFileUrl(String fileUrl) { this.fileUrl = fileUrl; }

    public Timestamp getPostDate() { return postDate; }
    public void setPostDate(Timestamp postDate) { this.postDate = postDate; }

    public int getLikesCount() { return likesCount; }
    public void setLikesCount(int likesCount) { this.likesCount = likesCount; }

    public boolean isLikedByCurrentUser() { return likedByCurrentUser; }
    public void setLikedByCurrentUser(boolean likedByCurrentUser) { this.likedByCurrentUser = likedByCurrentUser; }

    public List<Comment> getComments() { return comments; }
    public void setComments(List<Comment> comments) { this.comments = comments; }

    public String getFormattedDate() {
        if (postDate == null) return "";
        long diff = System.currentTimeMillis() - postDate.getTime();
        long minutes = diff / (60 * 1000);
        long hours = diff / (60 * 60 * 1000);
        long days = diff / (24 * 60 * 60 * 1000);

        if (minutes < 1) return "Just now";
        if (minutes < 60) return minutes + "m ago";
        if (hours < 24) return hours + "h ago";
        if (days < 7) return days + "d ago";
        return new SimpleDateFormat("MMM dd, yyyy").format(postDate);
    }

    public String toJson() {
        StringBuilder sb = new StringBuilder();
        sb.append("{");
        sb.append("\"postId\":").append(postId).append(",");
        sb.append("\"userId\":").append(userId).append(",");
        sb.append("\"authorName\":\"").append(JsonUtil.escape(authorName != null ? authorName : "")).append("\",");
        sb.append("\"authorHeadline\":\"").append(JsonUtil.escape(authorHeadline != null ? authorHeadline : "")).append("\",");
        sb.append("\"authorAvatar\":\"").append(JsonUtil.escape(authorAvatar != null ? authorAvatar : "")).append("\",");
        sb.append("\"content\":\"").append(JsonUtil.escape(content != null ? content : "")).append("\",");
        sb.append("\"image\":\"").append(JsonUtil.escape(image != null ? image : "")).append("\",");
        sb.append("\"fileUrl\":\"").append(JsonUtil.escape(fileUrl != null ? fileUrl : "")).append("\",");
        sb.append("\"formattedDate\":\"").append(JsonUtil.escape(getFormattedDate())).append("\",");
        sb.append("\"likesCount\":").append(likesCount).append(",");
        sb.append("\"likedByCurrentUser\":").append(likedByCurrentUser).append(",");
        sb.append("\"comments\":[");
        for (int i = 0; i < comments.size(); i++) {
            sb.append(comments.get(i).toJson());
            if (i < comments.size() - 1) sb.append(",");
        }
        sb.append("]");
        sb.append("}");
        return sb.toString();
    }
}
