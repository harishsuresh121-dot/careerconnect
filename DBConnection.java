package servlet;

import java.sql.Connection;

/**
 * Compatibility wrapper for DBConnection in servlet package.
 */
public class DBConnection {
    public static Connection getConnection() {
        return com.careerconnect.config.DBConnection.getConnection();
    }
}
