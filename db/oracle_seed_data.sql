-- ====================================================================
-- CAREERCONNECT - PROFESSIONAL NETWORKING APPLICATION
-- Oracle Database Sample Seed Data
-- ====================================================================

-- 1. INSERT USERS
INSERT INTO USERS (USER_ID, NAME, EMAIL, PASSWORD, HEADLINE) 
VALUES (USER_SEQ.NEXTVAL, 'Harish S', 'harish@careerconnect.com', 'Harish@123', 'Full Stack Java & Cloud Engineer | Oracle Database Specialist');

INSERT INTO USERS (USER_ID, NAME, EMAIL, PASSWORD, HEADLINE) 
VALUES (USER_SEQ.NEXTVAL, 'Sophia Chen', 'sophia.chen@techcorp.com', 'Sophia@123', 'Staff AI / ML Engineer @ NextGen Labs | Ex-Google');

INSERT INTO USERS (USER_ID, NAME, EMAIL, PASSWORD, HEADLINE) 
VALUES (USER_SEQ.NEXTVAL, 'Alexander Wright', 'alex.wright@devmatrix.io', 'Alex@123', 'VP of Engineering @ DevMatrix | Microservices & Distributed Systems');

INSERT INTO USERS (USER_ID, NAME, EMAIL, PASSWORD, HEADLINE) 
VALUES (USER_SEQ.NEXTVAL, 'Priya Sharma', 'priya.s@talentbridge.com', 'Priya@123', 'Senior Technical Recruiter @ TalentBridge | Hiring Java & Cloud Engineers');

INSERT INTO USERS (USER_ID, NAME, EMAIL, PASSWORD, HEADLINE) 
VALUES (USER_SEQ.NEXTVAL, 'Marcus Vance', 'marcus.v@innovatesoft.com', 'Marcus@123', 'Lead UI/UX Architect & Frontend Developer | Design Systems');

-- 2. INSERT PROFILES
INSERT INTO PROFILE (PROFILE_ID, USER_ID, BIO, LOCATION, IMAGE, BANNER_IMAGE, COMPANY, EDUCATION, PHONE, WEBSITE)
VALUES (PROFILE_SEQ.NEXTVAL, 1, 'Passionate Full-Stack Developer specializing in enterprise Java architectures, Oracle database systems, modern JavaScript, and scalable cloud solutions.',
'Coimbatore, Tamil Nadu, India', 'avatar1.png', 'banner1.png', 'Enterprise Systems Ltd.', 'Master of Science in Computer Science', '+91 98765 43210', 'https://github.com/harish-dev');

INSERT INTO PROFILE (PROFILE_ID, USER_ID, BIO, LOCATION, IMAGE, BANNER_IMAGE, COMPANY, EDUCATION, PHONE, WEBSITE)
VALUES (PROFILE_SEQ.NEXTVAL, 2, 
'Building intelligent autonomous systems and high-throughput deep learning pipelines. Published researcher in computer vision and natural language processing.',
'Seattle, WA', 'avatar2.png', 'banner2.png', 'NextGen Labs', 'Ph.D. in Artificial Intelligence, Stanford', '+1 (555) 012-9843', 'https://sophiachen.ai');

INSERT INTO PROFILE (PROFILE_ID, USER_ID, BIO, LOCATION, IMAGE, BANNER_IMAGE, COMPANY, EDUCATION, PHONE, WEBSITE)
VALUES (PROFILE_SEQ.NEXTVAL, 3, 
'Engineering leader focused on team empowerment, fault-tolerant cloud backends, and low-latency API architectures.',
'Austin, TX', 'avatar3.png', 'banner3.png', 'DevMatrix Solutions', 'B.S. in Computer Engineering, UT Austin', '+1 (555) 017-4829', 'https://alexwright.tech');

INSERT INTO PROFILE (PROFILE_ID, USER_ID, BIO, LOCATION, IMAGE, BANNER_IMAGE, COMPANY, EDUCATION, PHONE, WEBSITE)
VALUES (PROFILE_SEQ.NEXTVAL, 4, 
'Connecting elite tech talent with top-tier organizations. Currently hiring Principal Java Engineers, Data Architects, and Product Leaders.',
'New York, NY', 'avatar4.png', 'banner4.png', 'TalentBridge Global', 'B.A. in Human Resources & Business Administration', '+1 (555) 014-7291', 'https://talentbridge.com/priya');

INSERT INTO PROFILE (PROFILE_ID, USER_ID, BIO, LOCATION, IMAGE, BANNER_IMAGE, COMPANY, EDUCATION, PHONE, WEBSITE)
VALUES (PROFILE_SEQ.NEXTVAL, 5, 
'Designing accessible, hyper-polished user interfaces for modern web and mobile applications with focus on micro-interactions and performance.',
'Boston, MA', 'avatar5.png', 'banner5.png', 'InnovateSoft', 'B.Des. in Interactive Digital Media, MIT', '+1 (555) 018-3729', 'https://marcusvance.design');

-- 3. INSERT SKILLS
INSERT INTO SKILLS (SKILL_ID, SKILL_NAME) VALUES (SKILL_SEQ.NEXTVAL, 'Java');
INSERT INTO SKILLS (SKILL_ID, SKILL_NAME) VALUES (SKILL_SEQ.NEXTVAL, 'Oracle Database');
INSERT INTO SKILLS (SKILL_ID, SKILL_NAME) VALUES (SKILL_SEQ.NEXTVAL, 'SQL / PL-SQL');
INSERT INTO SKILLS (SKILL_ID, SKILL_NAME) VALUES (SKILL_SEQ.NEXTVAL, 'JavaScript');
INSERT INTO SKILLS (SKILL_ID, SKILL_NAME) VALUES (SKILL_SEQ.NEXTVAL, 'HTML5 & CSS3');
INSERT INTO SKILLS (SKILL_ID, SKILL_NAME) VALUES (SKILL_SEQ.NEXTVAL, 'Spring Boot');
INSERT INTO SKILLS (SKILL_ID, SKILL_NAME) VALUES (SKILL_SEQ.NEXTVAL, 'Microservices');
INSERT INTO SKILLS (SKILL_ID, SKILL_NAME) VALUES (SKILL_SEQ.NEXTVAL, 'RESTful APIs');
INSERT INTO SKILLS (SKILL_ID, SKILL_NAME) VALUES (SKILL_SEQ.NEXTVAL, 'Docker & Kubernetes');
INSERT INTO SKILLS (SKILL_ID, SKILL_NAME) VALUES (SKILL_SEQ.NEXTVAL, 'Machine Learning');

-- 4. INSERT USER SKILLS
INSERT INTO USER_SKILLS (USER_ID, SKILL_ID, ENDORSEMENTS) VALUES (1, 1, 24);
INSERT INTO USER_SKILLS (USER_ID, SKILL_ID, ENDORSEMENTS) VALUES (1, 2, 19);
INSERT INTO USER_SKILLS (USER_ID, SKILL_ID, ENDORSEMENTS) VALUES (1, 3, 15);
INSERT INTO USER_SKILLS (USER_ID, SKILL_ID, ENDORSEMENTS) VALUES (1, 4, 18);
INSERT INTO USER_SKILLS (USER_ID, SKILL_ID, ENDORSEMENTS) VALUES (1, 5, 12);
INSERT INTO USER_SKILLS (USER_ID, SKILL_ID, ENDORSEMENTS) VALUES (1, 8, 20);

INSERT INTO USER_SKILLS (USER_ID, SKILL_ID, ENDORSEMENTS) VALUES (2, 10, 42);
INSERT INTO USER_SKILLS (USER_ID, SKILL_ID, ENDORSEMENTS) VALUES (2, 1, 16);
INSERT INTO USER_SKILLS (USER_ID, SKILL_ID, ENDORSEMENTS) VALUES (2, 9, 21);

INSERT INTO USER_SKILLS (USER_ID, SKILL_ID, ENDORSEMENTS) VALUES (3, 1, 35);
INSERT INTO USER_SKILLS (USER_ID, SKILL_ID, ENDORSEMENTS) VALUES (3, 6, 28);
INSERT INTO USER_SKILLS (USER_ID, SKILL_ID, ENDORSEMENTS) VALUES (3, 7, 30);
INSERT INTO USER_SKILLS (USER_ID, SKILL_ID, ENDORSEMENTS) VALUES (3, 9, 25);

INSERT INTO USER_SKILLS (USER_ID, SKILL_ID, ENDORSEMENTS) VALUES (5, 4, 38);
INSERT INTO USER_SKILLS (USER_ID, SKILL_ID, ENDORSEMENTS) VALUES (5, 5, 40);

-- 5. INSERT CONNECTIONS
INSERT INTO CONNECTIONS (CONNECTION_ID, SENDER_ID, RECEIVER_ID, STATUS) 
VALUES (CONNECTION_SEQ.NEXTVAL, 1, 2, 'ACCEPTED');

INSERT INTO CONNECTIONS (CONNECTION_ID, SENDER_ID, RECEIVER_ID, STATUS) 
VALUES (CONNECTION_SEQ.NEXTVAL, 1, 3, 'ACCEPTED');

INSERT INTO CONNECTIONS (CONNECTION_ID, SENDER_ID, RECEIVER_ID, STATUS) 
VALUES (CONNECTION_SEQ.NEXTVAL, 4, 1, 'PENDING');

INSERT INTO CONNECTIONS (CONNECTION_ID, SENDER_ID, RECEIVER_ID, STATUS) 
VALUES (CONNECTION_SEQ.NEXTVAL, 5, 1, 'PENDING');

INSERT INTO CONNECTIONS (CONNECTION_ID, SENDER_ID, RECEIVER_ID, STATUS) 
VALUES (CONNECTION_SEQ.NEXTVAL, 2, 3, 'ACCEPTED');

-- 6. INSERT POSTS
INSERT INTO POSTS (POST_ID, USER_ID, CONTENT, IMAGE, FILE_URL, POST_DATE, LIKES_COUNT)
VALUES (POST_SEQ.NEXTVAL, 1, 
'Excited to launch our new enterprise architecture featuring high-availability Oracle Database clustering, high-throughput Java endpoints, and reactive client interfaces! Feel free to connect and discuss best practices for database connection pooling and low-latency transaction handling.',
'post_java_oracle.png', NULL, CURRENT_TIMESTAMP - INTERVAL '2' HOUR, 15);

INSERT INTO POSTS (POST_ID, USER_ID, CONTENT, IMAGE, FILE_URL, POST_DATE, LIKES_COUNT)
VALUES (POST_SEQ.NEXTVAL, 2, 
'Just published our new paper on optimized model inference for edge computing environments. Check out the key takeaways on latency reduction and memory footprint compaction in high-load scenarios.',
NULL, 'ai_research_paper.pdf', CURRENT_TIMESTAMP - INTERVAL '5' HOUR, 38);

INSERT INTO POSTS (POST_ID, USER_ID, CONTENT, IMAGE, FILE_URL, POST_DATE, LIKES_COUNT)
VALUES (POST_SEQ.NEXTVAL, 3, 
'Architecture tip: Always ensure your connection pool settings (min/max size, max wait timeout, validation queries) are tuned for peak traffic rather than average load. Resilience is built on proactive bounds!',
NULL, NULL, CURRENT_TIMESTAMP - INTERVAL '1' DAY, 27);

INSERT INTO POSTS (POST_ID, USER_ID, CONTENT, IMAGE, FILE_URL, POST_DATE, LIKES_COUNT)
VALUES (POST_SEQ.NEXTVAL, 4, 
'We are actively hiring 3 Senior Java / Oracle Backend Engineers and 1 Lead DevOps Engineer for our rapid-growth cloud client in Austin & Remote. Direct message me or apply through the CareerConnect Jobs tab!',
NULL, NULL, CURRENT_TIMESTAMP - INTERVAL '1' DAY, 45);

-- 7. INSERT POST LIKES & COMMENTS
INSERT INTO POST_LIKES (LIKE_ID, POST_ID, USER_ID) VALUES (LIKE_SEQ.NEXTVAL, 1, 2);
INSERT INTO POST_LIKES (LIKE_ID, POST_ID, USER_ID) VALUES (LIKE_SEQ.NEXTVAL, 1, 3);
INSERT INTO POST_LIKES (LIKE_ID, POST_ID, USER_ID) VALUES (LIKE_SEQ.NEXTVAL, 1, 5);

INSERT INTO POST_COMMENTS (COMMENT_ID, POST_ID, USER_ID, COMMENT_TEXT) 
VALUES (COMMENT_SEQ.NEXTVAL, 1, 2, 'Great work Harish! The throughput benchmark is very impressive.');

INSERT INTO POST_COMMENTS (COMMENT_ID, POST_ID, USER_ID, COMMENT_TEXT) 
VALUES (COMMENT_SEQ.NEXTVAL, 1, 3, 'Solid architecture. Especially like the clean DAO separation and Oracle connection caching.');

-- 8. INSERT MESSAGES
INSERT INTO MESSAGES (MESSAGE_ID, SENDER_ID, RECEIVER_ID, CONTENT, MSG_DATE, IS_READ)
VALUES (MESSAGE_SEQ.NEXTVAL, 2, 1, 'Hi Harish! Saw your latest post on Oracle database pooling. Would love to collaborate on a tech talk next month.', CURRENT_TIMESTAMP - INTERVAL '3' HOUR, 1);

INSERT INTO MESSAGES (MESSAGE_ID, SENDER_ID, RECEIVER_ID, CONTENT, MSG_DATE, IS_READ)
VALUES (MESSAGE_SEQ.NEXTVAL, 1, 2, 'Hi Sophia! That sounds great. Let me know what date works best for you and we can set up an outline.', CURRENT_TIMESTAMP - INTERVAL '2' HOUR, 1);

INSERT INTO MESSAGES (MESSAGE_ID, SENDER_ID, RECEIVER_ID, CONTENT, MSG_DATE, IS_READ)
VALUES (MESSAGE_SEQ.NEXTVAL, 2, 1, 'Awesome! How about Thursday next week at 2 PM PST?', CURRENT_TIMESTAMP - INTERVAL '30' MINUTE, 0);

-- 9. INSERT JOBS
INSERT INTO JOBS (JOB_ID, POSTER_ID, TITLE, COMPANY, LOCATION, JOB_TYPE, SALARY_RANGE, DESCRIPTION)
VALUES (JOB_SEQ.NEXTVAL, 4, 'Senior Java Backend Engineer', 'DevMatrix Solutions', 'Bengaluru, Karnataka (Hybrid)', 'Full-time', '₹18,00,000 - ₹24,00,000',
'We are looking for an experienced Java Software Engineer to design, build, and optimize high-throughput distributed microservices using Java, Spring, Oracle Database, and Docker.');

INSERT INTO JOBS (JOB_ID, POSTER_ID, TITLE, COMPANY, LOCATION, JOB_TYPE, SALARY_RANGE, DESCRIPTION)
VALUES (JOB_SEQ.NEXTVAL, 4, 'Oracle Database Administrator & Architect', 'Enterprise Systems Ltd.', 'Hyderabad, Telangana (On-site)', 'Full-time', '₹20,00,000 - ₹28,00,000',
'Seeking a Lead Oracle DBA with deep expertise in Oracle 19c/21c, RAC, Data Guard, SQL tuning, performance diagnostics, and backup & recovery procedures.');

INSERT INTO JOBS (JOB_ID, POSTER_ID, TITLE, COMPANY, LOCATION, JOB_TYPE, SALARY_RANGE, DESCRIPTION)
VALUES (JOB_SEQ.NEXTVAL, 5, 'Senior Frontend UI/UX Developer', 'InnovateSoft', 'Remote / Pune', 'Full-time', '₹15,00,000 - ₹20,00,000',
'Join our design systems team to craft silky-smooth, accessible web applications using vanilla JavaScript, HTML5, CSS3, and modern reactive patterns.');

COMMIT;
