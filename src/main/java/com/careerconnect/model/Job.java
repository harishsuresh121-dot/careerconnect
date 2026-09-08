package com.careerconnect.model;

import com.careerconnect.util.JsonUtil;
import java.sql.Timestamp;
import java.text.SimpleDateFormat;

public class Job {
    private int jobId;
    private int posterId;
    private String posterName;
    private String title;
    private String company;
    private String location;
    private String jobType;
    private String salaryRange;
    private String description;
    private Timestamp postedDate;
    private boolean applied;

    public Job() {}

    public int getJobId() { return jobId; }
    public void setJobId(int jobId) { this.jobId = jobId; }

    public int getPosterId() { return posterId; }
    public void setPosterId(int posterId) { this.posterId = posterId; }

    public String getPosterName() { return posterName; }
    public void setPosterName(String posterName) { this.posterName = posterName; }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getCompany() { return company; }
    public void setCompany(String company) { this.company = company; }

    public String getLocation() { return location; }
    public void setLocation(String location) { this.location = location; }

    public String getJobType() { return jobType; }
    public void setJobType(String jobType) { this.jobType = jobType; }

    public String getSalaryRange() { return salaryRange; }
    public void setSalaryRange(String salaryRange) { this.salaryRange = salaryRange; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public Timestamp getPostedDate() { return postedDate; }
    public void setPostedDate(Timestamp postedDate) { this.postedDate = postedDate; }

    public boolean isApplied() { return applied; }
    public void setApplied(boolean applied) { this.applied = applied; }

    public String getFormattedDate() {
        if (postedDate == null) return "";
        return new SimpleDateFormat("MMM dd, yyyy").format(postedDate);
    }

    public String toJson() {
        return "{" +
                "\"jobId\":" + jobId + "," +
                "\"posterId\":" + posterId + "," +
                "\"posterName\":\"" + JsonUtil.escape(posterName != null ? posterName : "") + "\"," +
                "\"title\":\"" + JsonUtil.escape(title != null ? title : "") + "\"," +
                "\"company\":\"" + JsonUtil.escape(company != null ? company : "") + "\"," +
                "\"location\":\"" + JsonUtil.escape(location != null ? location : "") + "\"," +
                "\"jobType\":\"" + JsonUtil.escape(jobType != null ? jobType : "") + "\"," +
                "\"salaryRange\":\"" + JsonUtil.escape(salaryRange != null ? salaryRange : "") + "\"," +
                "\"description\":\"" + JsonUtil.escape(description != null ? description : "") + "\"," +
                "\"formattedDate\":\"" + JsonUtil.escape(getFormattedDate()) + "\"," +
                "\"applied\":" + applied +
                "}";
    }
}
