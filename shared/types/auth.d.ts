declare module '#auth-utils' {
  interface User {
    /**
     * User identifier in uuid v4 format
     */
    id: string;

    /**
     * Username
     */
    username: string;
  }

  interface UserSession {
    
  }

  interface SecureSessionData {
    
  }
}

export {}