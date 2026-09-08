package com.careerconnect.model;

import com.careerconnect.util.JsonUtil;
import java.util.ArrayList;
import java.util.List;

public class Profile {
    private int profileId;
    private int userId;
    private String name;
    private String email;
    private String headline;
    private String bio;
    private String location;
    private String image;
    private String bannerImage;
    private String company;
    private String education;
    private String phone;
    private String website;
    private int connectionCount;
    private int postCount;
    private List<Skill> skills = new ArrayList<>();

    public Profile() {}

    public int getProfileId() { return profileId; }
    public void setProfileId(int profileId) { this.profileId = profileId; }

    public int getUserId() { return userId; }
    public void setUserId(int userId) { this.userId = userId; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getHeadline() { return headline; }
    public void setHeadline(String headline) { this.headline = headline; }

    public String getBio() { return bio; }
    public void setBio(String bio) { this.bio = bio; }

    public String getLocation() { return location; }
    public void setLocation(String location) { this.location = location; }

    public String getImage() { return image; }
    public void setImage(String image) { this.image = image; }

    public String getBannerImage() { return bannerImage; }
    public void setBannerImage(String bannerImage) { this.bannerImage = bannerImage; }

    public String getCompany() { return company; }
    public void setCompany(String company) { this.company = company; }

    public String getEducation() { return education; }
    public void setEducation(String education) { this.education = education; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public String getWebsite() { return website; }
    public void setWebsite(String website) { this.website = website; }

    public int getConnectionCount() { return connectionCount; }
    public void setConnectionCount(int connectionCount) { this.connectionCount = connectionCount; }

    public int getPostCount() { return postCount; }
    public void setPostCount(int postCount) { this.postCount = postCount; }

    public List<Skill> getSkills() { return skills; }
    public void setSkills(List<Skill> skills) { this.skills = skills; }

    public String toJson() {
        StringBuilder sb = new StringBuilder();
        sb.append("{");
        sb.append("\"profileId\":").append(profileId).append(",");
        sb.append("\"userId\":").append(userId).append(",");
        sb.append("\"name\":\"").append(JsonUtil.escape(name)).append("\",");
        sb.append("\"email\":\"").append(JsonUtil.escape(email)).append("\",");
        sb.append("\"headline\":\"").append(JsonUtil.escape(headline != null ? headline : "")).append("\",");
        sb.append("\"bio\":\"").append(JsonUtil.escape(bio != null ? bio : "")).append("\",");
        sb.append("\"location\":\"").append(JsonUtil.escape(location != null ? location : "")).append("\",");
        sb.append("\"image\":\"").append(JsonUtil.escape(image != null ? image : "")).append("\",");
        sb.append("\"bannerImage\":\"").append(JsonUtil.escape(bannerImage != null ? bannerImage : "")).append("\",");
        sb.append("\"company\":\"").append(JsonUtil.escape(company != null ? company : "")).append("\",");
        sb.append("\"education\":\"").append(JsonUtil.escape(education != null ? education : "")).append("\",");
        sb.append("\"phone\":\"").append(JsonUtil.escape(phone != null ? phone : "")).append("\",");
        sb.append("\"website\":\"").append(JsonUtil.escape(website != null ? website : "")).append("\",");
        sb.append("\"connectionCount\":").append(connectionCount).append(",");
        sb.append("\"postCount\":").append(postCount).append(",");
        sb.append("\"skills\":[");
        for (int i = 0; i < skills.size(); i++) {
            sb.append(skills.get(i).toJson());
            if (i < skills.size() - 1) sb.append(",");
        }
        sb.append("]");
        sb.append("}");
        return sb.toString();
    }
}
