package com.careerconnect.dao;

import com.careerconnect.config.DBConnection;
import com.careerconnect.model.Comment;
import com.careerconnect.model.Post;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.util.ArrayList;
import java.util.List;

public class PostDAO {

    public List<Post> getFeedPosts(int currentUserId) {
        List<Post> list = new ArrayList<>();
        String sql = "SELECT P.POST_ID, P.USER_ID, P.CONTENT, P.IMAGE, P.FILE_URL, P.POST_DATE, P.LIKES_COUNT, " +
                     "U.NAME, U.HEADLINE, PR.IMAGE AS AVATAR, " +
                     "(SELECT COUNT(*) FROM POST_LIKES PL WHERE PL.POST_ID = P.POST_ID AND PL.USER_ID = ?) AS LIKED_BY_ME " +
                     "FROM POSTS P " +
                     "JOIN USERS U ON P.USER_ID = U.USER_ID " +
                     "LEFT JOIN PROFILE PR ON P.USER_ID = PR.USER_ID " +
                     "ORDER BY P.POST_DATE DESC";
        Connection con = null;
        PreparedStatement ps = null;
        ResultSet rs = null;
        try {
            con = DBConnection.getConnection();
            ps = con.prepareStatement(sql);
            ps.setInt(1, currentUserId);
            rs = ps.executeQuery();
            while (rs.next()) {
                Post post = new Post();
                int postId = rs.getInt("POST_ID");
                post.setPostId(postId);
                post.setUserId(rs.getInt("USER_ID"));
                post.setContent(rs.getString("CONTENT"));
                post.setImage(rs.getString("IMAGE"));
                post.setFileUrl(rs.getString("FILE_URL"));
                post.setPostDate(rs.getTimestamp("POST_DATE"));
                post.setLikesCount(rs.getInt("LIKES_COUNT"));
                post.setAuthorName(rs.getString("NAME"));
                post.setAuthorHeadline(rs.getString("HEADLINE"));
                post.setAuthorAvatar(rs.getString("AVATAR"));
                post.setLikedByCurrentUser(rs.getInt("LIKED_BY_ME") > 0);

                // Fetch comments for this post
                post.setComments(getCommentsForPost(con, postId));
                list.add(post);
            }
        } catch (Exception e) {
            e.printStackTrace();
        } finally {
            DBConnection.closeQuietly(rs, ps, con);
        }
        return list;
    }

    public List<Post> getPostsByUserId(int userId, int currentUserId) {
        List<Post> list = new ArrayList<>();
        String sql = "SELECT P.POST_ID, P.USER_ID, P.CONTENT, P.IMAGE, P.FILE_URL, P.POST_DATE, P.LIKES_COUNT, " +
                     "U.NAME, U.HEADLINE, PR.IMAGE AS AVATAR, " +
                     "(SELECT COUNT(*) FROM POST_LIKES PL WHERE PL.POST_ID = P.POST_ID AND PL.USER_ID = ?) AS LIKED_BY_ME " +
                     "FROM POSTS P " +
                     "JOIN USERS U ON P.USER_ID = U.USER_ID " +
                     "LEFT JOIN PROFILE PR ON P.USER_ID = PR.USER_ID " +
                     "WHERE P.USER_ID = ? " +
                     "ORDER BY P.POST_DATE DESC";
        Connection con = null;
        PreparedStatement ps = null;
        ResultSet rs = null;
        try {
            con = DBConnection.getConnection();
            ps = con.prepareStatement(sql);
            ps.setInt(1, currentUserId);
            ps.setInt(2, userId);
            rs = ps.executeQuery();
            while (rs.next()) {
                Post post = new Post();
                int postId = rs.getInt("POST_ID");
                post.setPostId(postId);
                post.setUserId(rs.getInt("USER_ID"));
                post.setContent(rs.getString("CONTENT"));
                post.setImage(rs.getString("IMAGE"));
                post.setFileUrl(rs.getString("FILE_URL"));
                post.setPostDate(rs.getTimestamp("POST_DATE"));
                post.setLikesCount(rs.getInt("LIKES_COUNT"));
                post.setAuthorName(rs.getString("NAME"));
                post.setAuthorHeadline(rs.getString("HEADLINE"));
                post.setAuthorAvatar(rs.getString("AVATAR"));
                post.setLikedByCurrentUser(rs.getInt("LIKED_BY_ME") > 0);

                post.setComments(getCommentsForPost(con, postId));
                list.add(post);
            }
        } catch (Exception e) {
            e.printStackTrace();
        } finally {
            DBConnection.closeQuietly(rs, ps, con);
        }
        return list;
    }

    public boolean createPost(int userId, String content, String image, String fileUrl) {
        String sql = "INSERT INTO POSTS (POST_ID, USER_ID, CONTENT, IMAGE, FILE_URL, POST_DATE, LIKES_COUNT) " +
                     "VALUES (POST_SEQ.NEXTVAL, ?, ?, ?, ?, CURRENT_TIMESTAMP, 0)";
        Connection con = null;
        PreparedStatement ps = null;
        try {
            con = DBConnection.getConnection();
            ps = con.prepareStatement(sql);
            ps.setInt(1, userId);
            ps.setString(2, content);
            ps.setString(3, image);
            ps.setString(4, fileUrl);
            return ps.executeUpdate() > 0;
        } catch (Exception e) {
            e.printStackTrace();
            return false;
        } finally {
            DBConnection.closeQuietly(ps, con);
        }
    }

    public boolean deletePost(int postId, int userId) {
        String sql = "DELETE FROM POSTS WHERE POST_ID = ? AND USER_ID = ?";
        Connection con = null;
        PreparedStatement ps = null;
        try {
            con = DBConnection.getConnection();
            ps = con.prepareStatement(sql);
            ps.setInt(1, postId);
            ps.setInt(2, userId);
            return ps.executeUpdate() > 0;
        } catch (Exception e) {
            e.printStackTrace();
            return false;
        } finally {
            DBConnection.closeQuietly(ps, con);
        }
    }

    public Post getPostById(int postId, int currentUserId) {
        String sql = "SELECT P.POST_ID, P.USER_ID, P.CONTENT, P.IMAGE, P.FILE_URL, P.POST_DATE, P.LIKES_COUNT, " +
                     "U.NAME, U.HEADLINE, PR.IMAGE AS AVATAR, " +
                     "(SELECT COUNT(*) FROM POST_LIKES PL WHERE PL.POST_ID = P.POST_ID AND PL.USER_ID = ?) AS LIKED_BY_ME " +
                     "FROM POSTS P " +
                     "JOIN USERS U ON P.USER_ID = U.USER_ID " +
                     "LEFT JOIN PROFILE PR ON P.USER_ID = PR.USER_ID " +
                     "WHERE P.POST_ID = ?";
        Connection con = null;
        PreparedStatement ps = null;
        ResultSet rs = null;
        try {
            con = DBConnection.getConnection();
            ps = con.prepareStatement(sql);
            ps.setInt(1, currentUserId);
            ps.setInt(2, postId);
            rs = ps.executeQuery();
            if (rs.next()) {
                Post post = new Post();
                post.setPostId(rs.getInt("POST_ID"));
                post.setUserId(rs.getInt("USER_ID"));
                post.setContent(rs.getString("CONTENT"));
                post.setImage(rs.getString("IMAGE"));
                post.setFileUrl(rs.getString("FILE_URL"));
                post.setPostDate(rs.getTimestamp("POST_DATE"));
                post.setLikesCount(rs.getInt("LIKES_COUNT"));
                post.setAuthorName(rs.getString("NAME"));
                post.setAuthorHeadline(rs.getString("HEADLINE"));
                post.setAuthorAvatar(rs.getString("AVATAR"));
                post.setLikedByCurrentUser(rs.getInt("LIKED_BY_ME") > 0);
                post.setComments(getCommentsForPost(con, postId));
                return post;
            }
        } catch (Exception e) {
            e.printStackTrace();
        } finally {
            DBConnection.closeQuietly(rs, ps, con);
        }
        return null;
    }

    public boolean sharePost(int userId, int originalPostId, String commentary) {
        Post original = getPostById(originalPostId, userId);
        if (original == null) return false;

        StringBuilder sb = new StringBuilder();
        if (commentary != null && !commentary.trim().isEmpty()) {
            sb.append(commentary.trim()).append("\n\n");
        }
        sb.append("🔁 Reposted from ").append(original.getAuthorName()).append(":\n");
        sb.append("“").append(original.getContent()).append("”");

        return createPost(userId, sb.toString(), original.getImage(), original.getFileUrl());
    }

    public boolean toggleLike(int postId, int userId) {
        Connection con = null;
        try {
            con = DBConnection.getConnection();
            con.setAutoCommit(false);

            PreparedStatement psCheck = con.prepareStatement("SELECT LIKE_ID FROM POST_LIKES WHERE POST_ID = ? AND USER_ID = ?");
            psCheck.setInt(1, postId);
            psCheck.setInt(2, userId);
            ResultSet rs = psCheck.executeQuery();
            boolean liked = rs.next();
            rs.close();
            psCheck.close();

            if (liked) {
                PreparedStatement psDel = con.prepareStatement("DELETE FROM POST_LIKES WHERE POST_ID = ? AND USER_ID = ?");
                psDel.setInt(1, postId);
                psDel.setInt(2, userId);
                psDel.executeUpdate();
                psDel.close();

                PreparedStatement psDec = con.prepareStatement("UPDATE POSTS SET LIKES_COUNT = GREATEST(0, LIKES_COUNT - 1) WHERE POST_ID = ?");
                psDec.setInt(1, postId);
                psDec.executeUpdate();
                psDec.close();
            } else {
                PreparedStatement psIns = con.prepareStatement("INSERT INTO POST_LIKES (LIKE_ID, POST_ID, USER_ID, LIKED_AT) VALUES (LIKE_SEQ.NEXTVAL, ?, ?, CURRENT_TIMESTAMP)");
                psIns.setInt(1, postId);
                psIns.setInt(2, userId);
                psIns.executeUpdate();
                psIns.close();

                PreparedStatement psInc = con.prepareStatement("UPDATE POSTS SET LIKES_COUNT = LIKES_COUNT + 1 WHERE POST_ID = ?");
                psInc.setInt(1, postId);
                psInc.executeUpdate();
                psInc.close();
            }

            con.commit();
            return !liked;
        } catch (Exception e) {
            if (con != null) {
                try { con.rollback(); } catch (Exception ignored) {}
            }
            e.printStackTrace();
            return false;
        } finally {
            DBConnection.closeQuietly(con);
        }
    }

    public boolean addComment(int postId, int userId, String commentText) {
        String sql = "INSERT INTO POST_COMMENTS (COMMENT_ID, POST_ID, USER_ID, COMMENT_TEXT, CREATED_AT) " +
                     "VALUES (COMMENT_SEQ.NEXTVAL, ?, ?, ?, CURRENT_TIMESTAMP)";
        Connection con = null;
        PreparedStatement ps = null;
        try {
            con = DBConnection.getConnection();
            ps = con.prepareStatement(sql);
            ps.setInt(1, postId);
            ps.setInt(2, userId);
            ps.setString(3, commentText);
            return ps.executeUpdate() > 0;
        } catch (Exception e) {
            e.printStackTrace();
            return false;
        } finally {
            DBConnection.closeQuietly(ps, con);
        }
    }

    private List<Comment> getCommentsForPost(Connection con, int postId) {
        List<Comment> list = new ArrayList<>();
        String sql = "SELECT C.COMMENT_ID, C.POST_ID, C.USER_ID, C.COMMENT_TEXT, C.CREATED_AT, " +
                     "U.NAME, U.HEADLINE, PR.IMAGE AS AVATAR " +
                     "FROM POST_COMMENTS C " +
                     "JOIN USERS U ON C.USER_ID = U.USER_ID " +
                     "LEFT JOIN PROFILE PR ON C.USER_ID = PR.USER_ID " +
                     "WHERE C.POST_ID = ? ORDER BY C.CREATED_AT ASC";
        try (PreparedStatement ps = con.prepareStatement(sql)) {
            ps.setInt(1, postId);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    Comment c = new Comment();
                    c.setCommentId(rs.getInt("COMMENT_ID"));
                    c.setPostId(rs.getInt("POST_ID"));
                    c.setUserId(rs.getInt("USER_ID"));
                    c.setAuthorName(rs.getString("NAME"));
                    c.setAuthorHeadline(rs.getString("HEADLINE"));
                    c.setAuthorAvatar(rs.getString("AVATAR"));
                    c.setCommentText(rs.getString("COMMENT_TEXT"));
                    c.setCreatedAt(rs.getTimestamp("CREATED_AT"));
                    list.add(c);
                }
            }
        } catch (Exception e) {
            e.printStackTrace();
        }
        return list;
    }
}
