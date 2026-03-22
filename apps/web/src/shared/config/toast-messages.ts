export const TOAST_MESSAGES = {
  AUTH: {
    ACCESS_DENIED: {
      title: 'Access denied',
      description: 'You do not have permission to access this page',
    },
    OAUTH_CANCELLED: {
      title: 'Authorization cancelled',
      description: 'You closed the login popup or authorization failed.',
    },
    SESSION_EXPIRED: {
      title: 'Session expired',
      description: 'Please sign in again',
    },
    SIGN_IN_FAILED: {
      title: 'Sign in failed',
      description: 'Could not authenticate with Google. Please try again.',
    },
    WELCOME: {
      title: 'Welcome!',
      description: 'Signed in successfully',
    },
    MODERATION_PENDING: {
      title: 'Account pending',
      description: 'Your account is being reviewed. Please wait for approval.',
    },
  },
  CHAT: {
    SEND_FAILED: {
      title: 'Message failed',
      description: 'Could not send your message. Please try again.',
    },
  },
  TRACKER: {
    ENTRY_CREATED: {
      title: 'Entry saved',
      description: 'Your hours have been tracked successfully',
    },
    ENTRY_UPDATED: {
      title: 'Entry updated',
      description: 'Your entry has been updated successfully',
    },
    ENTRY_DELETED: {
      title: 'Entry deleted',
      description: 'Your entry has been deleted successfully',
    },
    SAVE_FAILED: {
      title: 'Save failed',
      description: 'Could not save your entry. Please try again.',
    },
    DELETE_FAILED: {
      title: 'Delete failed',
      description: 'Could not delete your entry. Please try again.',
    },
    VALIDATION_ERROR: {
      title: 'Validation error',
      description: 'Please fix errors in all weeks before saving.',
    },
  },
  MANAGER: {
    LOAD_FAILED: {
      title: 'Failed to load data',
      description: 'Could not load time tracking data. Please try again.',
    },
  },
} as const;
