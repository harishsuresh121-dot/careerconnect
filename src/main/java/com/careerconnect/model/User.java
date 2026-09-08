package com.careerconnect.model;

import com.careerconnect.util.JsonUtil;
import java.sql.Timestamp;

public class User {
    private int userId;
    private String name;
    private String email;
    private String password;
    private String headline;
    private Timestamp createdAt;
    private String avatar;
    private String location;
    private int connectionCount;

    public User() {}

    public User(int userId, String name, String email, String headline) {
        this.userId = userId;
        this.name = name;
        this.email = email;
        this.headline = headline;
    }

    public int getUserId() { return userId; }
    public void setUserId(int userId) { this.userId = userId; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }

    public String getHeadline() { return headline; }
    public void setHeadline(String headline) { this.headline = headline; }

    public Timestamp getCreatedAt() { return createdAt; }
    public void setCreatedAt(Timestamp createdAt) { this.createdAt = createdAt; }

    public String getAvatar() { return avatar; }
    public void setAvatar(String avatar) { this.avatar = avatar; }

    public String getLocation() { return location; }
    public void setLocation(String location) { this.location = location; }

    public int getConnectionCount() { return connectionCount; }
    public void setConnectionCount(int connectionCount) { this.connectionCount = connectionCount; }

    public String toJson() {
        return "{" +
                "\"userId\":" + userId + "," +
                "\"name\":\"" + JsonUtil.escape(name) + "\"," +
                "\"email\":\"" + JsonUtil.escape(email) + "\"," +
                "\"headline\":\"" + JsonUtil.escape(headline != null ? headline : "") + "\"," +
                "\"avatar\":\"" + JsonUtil.escape(avatar != null ? avatar : "") + "\"," +
                "\"location\":\"" + JsonUtil.escape(location != null ? location : "") + "\"," +
                "\"connectionCount\":" + connectionCount +
                "}";
    }
}
