/**
 * services/CommentService.gs
 * Comment management CRUD service
 */

const CommentService = {
  /**
   * Get comments for an entity
   * @param {string} entityType
   * @param {string} entityID
   * @returns {Array}
   */
  getComments: function(entityType, entityID) {
    const data = batchGetSheetData(SHEETS.COMMENTS);
    const comments = [];

    for (let i = 1; i < data.length; i++) {
      const [commentID, entType, entID, userID, content, mentions, createdAt, updatedAt, deleted] = data[i];

      if (entType === entityType && entID === entityID && !deleted) {
        const user = UserService.getUserByID(userID);

        comments.push({
          CommentID: commentID,
          EntityType: entType,
          EntityID: entID,
          UserID: userID,
          User: user,
          Content: content,
          Mentions: mentions,
          CreatedAt: createdAt,
          UpdatedAt: updatedAt
        });
      }
    }

    return comments;
  },

  /**
   * Create comment
   * @param {string} entityType
   * @param {string} entityID
   * @param {string} content
   * @returns {Object}
   */
  createComment: function(entityType, entityID, content) {
    const currentUser = getCurrentUser();
    const commentID = generateUUID();
    const now = new Date();

    // Extract mentions
    const mentions = extractMentions(content).join(',');

    const row = [
      commentID,
      entityType,
      entityID,
      currentUser.userID,
      content,
      mentions,
      now,
      '',
      false
    ];

    appendRows(SHEETS.COMMENTS, [row]);
    logAction(AUDIT_ACTIONS.CREATE, ENTITY_TYPES.COMMENT, commentID, '', '', truncate(content, 50));

    // Notify mentioned users
    if (mentions) {
      this.notifyMentions(commentID, content, entityType, entityID);
    }

    return this.getCommentByID(commentID);
  },

  /**
   * Get comment by ID
   * @param {string} commentID
   * @returns {Object|null}
   */
  getCommentByID: function(commentID) {
    const data = batchGetSheetData(SHEETS.COMMENTS);

    for (let i = 1; i < data.length; i++) {
      const [id, entityType, entityID, userID, content, mentions, createdAt, updatedAt, deleted] = data[i];

      if (id === commentID) {
        const user = UserService.getUserByID(userID);

        return {
          CommentID: id,
          EntityType: entityType,
          EntityID: entityID,
          UserID: userID,
          User: user,
          Content: content,
          Mentions: mentions,
          CreatedAt: createdAt,
          UpdatedAt: updatedAt,
          Deleted: deleted
        };
      }
    }

    return null;
  },

  /**
   * Update comment
   * @param {string} commentID
   * @param {string} content
   * @returns {Object}
   */
  updateComment: function(commentID, content) {
    const comment = this.getCommentByID(commentID);
    if (!comment) {
      throw new Error('Comment not found');
    }

    const currentUser = getCurrentUser();
    if (comment.UserID !== currentUser.userID && !isAdmin(currentUser.email)) {
      throw new Error('You can only edit your own comments');
    }

    const mentions = extractMentions(content).join(',');

    logAction(AUDIT_ACTIONS.UPDATE, ENTITY_TYPES.COMMENT, commentID, 'Content', comment.Content, content);

    updateRowByID(SHEETS.COMMENTS, commentID, {
      Content: content,
      Mentions: mentions,
      UpdatedAt: new Date()
    });

    // Notify newly mentioned users
    if (mentions) {
      this.notifyMentions(commentID, content, comment.EntityType, comment.EntityID);
    }

    return this.getCommentByID(commentID);
  },

  /**
   * Delete comment
   * @param {string} commentID
   * @returns {boolean}
   */
  deleteComment: function(commentID) {
    const comment = this.getCommentByID(commentID);
    if (!comment) {
      throw new Error('Comment not found');
    }

    const currentUser = getCurrentUser();
    if (comment.UserID !== currentUser.userID && !isAdmin(currentUser.email)) {
      throw new Error('You can only delete your own comments');
    }

    logAction(AUDIT_ACTIONS.DELETE, ENTITY_TYPES.COMMENT, commentID, 'Deleted', false, true);

    return updateRowByID(SHEETS.COMMENTS, commentID, { Deleted: true });
  },

  /**
   * Notify mentioned users
   * @param {string} commentID
   * @param {string} content
   * @param {string} entityType
   * @param {string} entityID
   */
  notifyMentions: function(commentID, content, entityType, entityID) {
    const mentionedEmails = extractMentions(content);
    const currentUser = getCurrentUser();

    mentionedEmails.forEach(email => {
      const user = UserService.getUserByEmail(email);
      if (user && user.UserID !== currentUser.userID) {
        NotificationService.queueNotification(
          user.UserID,
          NOTIFICATION_TYPES.MENTION,
          `${currentUser.name} mentioned you`,
          truncate(content, 100),
          entityType,
          entityID
        );
      }
    });
  }
};
