package com.careerconnect.model;

import com.careerconnect.util.JsonUtil;

public class Skill {
    private int skillId;
    private String skillName;
    private int endorsements;

    public Skill() {}

    public Skill(int skillId, String skillName, int endorsements) {
        this.skillId = skillId;
        this.skillName = skillName;
        this.endorsements = endorsements;
    }

    public int getSkillId() { return skillId; }
    public void setSkillId(int skillId) { this.skillId = skillId; }

    public String getSkillName() { return skillName; }
    public void setSkillName(String skillName) { this.skillName = skillName; }

    public int getEndorsements() { return endorsements; }
    public void setEndorsements(int endorsements) { this.endorsements = endorsements; }

    public String toJson() {
        return "{" +
                "\"skillId\":" + skillId + "," +
                "\"skillName\":\"" + JsonUtil.escape(skillName) + "\"," +
                "\"endorsements\":" + endorsements +
                "}";
    }
}
