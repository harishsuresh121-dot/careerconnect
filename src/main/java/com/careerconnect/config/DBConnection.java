package com.careerconnect.config;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.Properties;
import java.util.stream.Collectors;

/**
 * DBConnection - Oracle Database & Resilient JDBC Connection Manager.
 * Reads database parameters from db.properties and connects to Oracle Database.
 * Also provides automated table verification and fallback handling.
 */
public class DBConnection {

    private static String oracleDriver = "oracle.jdbc.OracleDriver";
    private static String oracleUrl = "jdbc:oracle:thin:@localhost:1521:xe";
    private static String oracleUser = "system";
    private static String oraclePassword = "harish";

    private static boolean fallbackEnabled = true;
    private static String fallbackDriver = "org.h2.Driver";
    private static String fallbackUrl = "jdbc:h2:file:./db/careerconnect;MODE=Oracle;DB_CLOSE_DELAY=-1";
    private static String fallbackUser = "sa";
    private static String fallbackPassword = "";

    private static boolean isInitialized = false;
    private static boolean usingOracle = true;

    static {
        loadProperties();
    }

    private static void loadProperties() {
        try (InputStream in = DBConnection.class.getResourceAsStream("/db.properties")) {
            if (in != null) {
                Properties props = new Properties();
                props.load(in);
                oracleDriver = props.getProperty("db.driver", oracleDriver);
                oracleUrl = props.getProperty("db.url", oracleUrl);
                oracleUser = props.getProperty("db.username", oracleUser);
                oraclePassword = props.getProperty("db.password", oraclePassword);

                fallbackEnabled = Boolean.parseBoolean(props.getProperty("db.fallback.enabled", "true"));
                fallbackDriver = props.getProperty("db.fallback.driver", fallbackDriver);
                fallbackUrl = props.getProperty("db.fallback.url", fallbackUrl);
                fallbackUser = props.getProperty("db.fallback.username", fallbackUser);
                fallbackPassword = props.getProperty("db.fallback.password", fallbackPassword);
            }
        } catch (Exception e) {
            System.err.println("[DBConnection] Warning: Could not load db.properties, using defaults: " + e.getMessage());
        }
    }

    /**
     * Obtains an active SQL Connection.
     * Attempts Oracle Database first; if Oracle is offline and fallback is enabled, falls back gracefully.
     */
    public static synchronized Connection getConnection() {
        Connection con = null;

        // 1. Try Oracle Database
        try {
            Class.forName(oracleDriver);
            con = DriverManager.getConnection(oracleUrl, oracleUser, oraclePassword);
            usingOracle = true;
            if (!isInitialized) {
                ensureSchema(con, false);
                isInitialized = true;
            }
            return con;
        } catch (Exception oracleEx) {
            System.err.println("[DBConnection] Primary Oracle connection failed: " + oracleEx.getMessage());
            
            // 2. Fallback if enabled
            if (fallbackEnabled) {
                try {
                    Class.forName(fallbackDriver);
                    con = DriverManager.getConnection(fallbackUrl, fallbackUser, fallbackPassword);
                    usingOracle = false;
                    System.out.println("[DBConnection] Connected via Local Fallback Engine (" + fallbackUrl + ")");
                    if (!isInitialized) {
                        ensureSchema(con, true);
                        isInitialized = true;
                    }
                    return con;
                } catch (Exception fallbackEx) {
                    System.err.println("[DBConnection] Fallback connection failed: " + fallbackEx.getMessage());
                }
            }
        }
        return con;
    }

    /**
     * Ensures all essential tables exist and auto-seeds them if empty.
     */
    private static void ensureSchema(Connection con, boolean isFallback) {
        Statement stmt = null;
        try {
            stmt = con.createStatement();
            boolean tablesExist = false;
            try {
                ResultSet rs = stmt.executeQuery("SELECT COUNT(*) FROM USERS");
                if (rs.next()) {
                    tablesExist = true;
                }
                rs.close();
            } catch (Exception checkEx) {
                tablesExist = false;
            }

            if (!tablesExist) {
                System.out.println("[DBConnection] Initializing database schema...");
                String schemaResource = isFallback ? "/h2-schema.sql" : "/db/oracle_schema.sql";
                executeSqlScript(con, schemaResource);
                
                // Seed initial demo data
                String seedResource = "/db/oracle_seed_data.sql";
                executeSqlScript(con, seedResource);
                System.out.println("[DBConnection] Schema & Seed data successfully initialized.");
            }
        } catch (Exception e) {
            System.err.println("[DBConnection] Notice on schema check: " + e.getMessage());
        } finally {
            closeQuietly(stmt, null);
        }
    }

    private static void executeSqlScript(Connection con, String resourcePath) {
        try (InputStream is = DBConnection.class.getResourceAsStream(resourcePath)) {
            if (is == null) return;
            BufferedReader reader = new BufferedReader(new InputStreamReader(is));
            String fullSql = reader.lines().collect(Collectors.joining("\n"));
            String[] statements = fullSql.split(";");
            try (Statement st = con.createStatement()) {
                for (String s : statements) {
                    String clean = s.trim();
                    if (!clean.isEmpty() && !clean.startsWith("--") && !clean.startsWith("/")) {
                        try {
                            st.execute(clean);
                        } catch (Exception ignored) {}
                    }
                }
            }
        } catch (Exception e) {
            System.err.println("[DBConnection] Error executing script " + resourcePath + ": " + e.getMessage());
        }
    }

    public static boolean isUsingOracle() {
        return usingOracle;
    }

    public static void closeQuietly(AutoCloseable... closeables) {
        for (AutoCloseable c : closeables) {
            if (c != null) {
                try {
                    c.close();
                } catch (Exception ignored) {}
            }
        }
    }
}
