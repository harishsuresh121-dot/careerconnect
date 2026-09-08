# CareerConnect - Professional Networking Web Application

[![Java](https://img.shields.io/badge/Java-21%2B-orange.svg)](https://www.oracle.com/java/)
[![Database](https://img.shields.io/badge/Database-Oracle%20XE%20%2F%2019c%20%2F%2021c-red.svg)](https://www.oracle.com/database/)
[![Frontend](https://img.shields.io/badge/Frontend-HTML5%20%7C%20CSS3%20%7C%20JavaScript-blue.svg)](https://developer.mozilla.org/)

CareerConnect is a full-featured, enterprise-grade professional networking platform built with a high-performance **Java HTTP/Servlet Backend**, **Oracle Database Enterprise Architecture**, and a **Modern, Responsive Web UI**.

---

## 🚀 Key Features

* **Feed & Real-Time Engagement**: Publish posts, upload media & attachments, interactive likes, and comment threads.
* **Smart Post Sharing & Reposting**: Repost with custom commentary, quote previews, direct chat sharing, and 1-click external sharing (WhatsApp, Twitter/X, LinkedIn, Email).
* **Comment System with User IDs & `@Mentions`**: Interactive commenter identity tags with profile linking and live `@mention` autocomplete.
* **Live GPS Location Access & Geocoding**: Browser-based geolocation with reverse geocoding to city/state/country (Coimbatore, Tamil Nadu, India) and profile sync.
* **Job Board in Indian Rupee (₹ INR)**: Regional job listings with salary brackets in INR, application tracking, and recruiter posting tools.
* **Network & Connections**: Send, accept, withdraw connection requests, search members, and explore 2nd/3rd-degree mutual connections.
* **Direct Messaging (Chat)**: Real-time 1-on-1 private messaging with unread badges.
* **Profile Management**: Upload custom avatar photos, edit headlines, experience, education, portfolio links, and skill endorsements.

---

## 🛠️ Technology Stack

* **Backend**: Java (JDK 17/21/26), Servlets & Standalone Sun HTTP Server (`EmbeddedServer`)
* **Database**: Oracle Database (XE, 19c, 21c, 23ai) / Oracle JDBC Driver (`ojdbc8.jar`)
* **Frontend**: Vanilla JavaScript (ES6+), HTML5 Semantic Structure, Modular CSS3
* **Icons & Fonts**: Font Awesome 6 Pro, Inter Typography

---

## 📁 Project Structure

```text
d:/Professional_Networking_application/
├── db/                                # Database SQL Scripts
│   ├── oracle_schema.sql             # Oracle DDL (Tables, Sequences, Indexes)
│   └── oracle_seed_data.sql          # Seed profiles, jobs, connections
├── lib/                               # Java Dependencies (Oracle JDBC, Servlets)
├── src/
│   ├── main/
│   │   ├── java/com/careerconnect/   # Backend Java Source Code
│   │   │   ├── config/               # DB Connection & Configuration
│   │   │   ├── dao/                  # Data Access Objects (User, Post, Job, etc.)
│   │   │   ├── model/                # Data Models (User, Post, Comment, etc.)
│   │   │   ├── server/               # EmbeddedServer.java
│   │   │   └── util/                 # JSON, Security & Password Hashing
│   │   └── webapp/                   # Frontend Web Application
│   │       ├── css/                  # Application Stylesheets
│   │       ├── js/                   # Frontend Modules (app.js, feed.js, etc.)
│   │       ├── images/               # Avatars, banners, and icons
│   │       └── *.html                # Web pages (feed, profile, jobs, etc.)
├── build.bat                          # 1-Click Java Compiler Script
├── run.bat                            # 1-Click Server Launch Script
└── README.md                          # Project Documentation
```

---

## ⚡ Quick Start & How to Run

### 1. Database Setup (Oracle Database)
Ensure your Oracle Database is running (e.g. `localhost:1521:xe` or `orcl`), and execute the schema and seed scripts:
```sql
@db/oracle_schema.sql;
@db/oracle_seed_data.sql;
```

### 2. Run the Application
Open **Command Prompt (CMD)** in the project directory:

```cmd
d:
cd d:\Professional_Networking_application
run.bat
```

Or run directly with Java:
```cmd
java -cp "bin;lib\*;src\main\resources" com.careerconnect.server.EmbeddedServer 8080
```

### 3. Open in Browser
Navigate to:
* **Home Feed**: `http://localhost:8080/feed.html`
* **Dashboard**: `http://localhost:8080/dashboard.html`
* **Login**: `http://localhost:8080/login.html`

### 🔑 Demo Credentials:
* **Email**: `harish@careerconnect.com`
* **Password**: `Harish@123`
