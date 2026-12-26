declare namespace NodeJS {
  interface ProcessEnv {
    PORT: string;
    HOST: string;
    PRIVATEKEY: string;
    RESET_PASSWORD_KEY: string;
    DB_NAME: string;
    DB_USER: string;
    DB_PASSWORD: string;
    DB_HOST: string;
    DB_PORT: string;

    // Optional settings used by this project
    NODE_ENV?: string;
    DB_DIALECT?: string;
    DB_STORAGE?: string;
    DB_LOGGING?: string;
    JWT_EXPIRES_IN?: string;
    RESET_TOKEN_EXPIRES_IN?: string;
    BCRYPT_ROUNDS?: string;
    API_URL?: string;
    CLIENT_URL?: string;
    MAIL_FROM?: string;
    SMTP_HOST?: string;
    SMTP_PORT?: string;
    SMTP_SECURE?: string;
    SMTP_USER?: string;
    SMTP_PASSWORD?: string;
    MAIL_LOG_DIR?: string;
    UPLOAD_DIR?: string;
    MAX_UPLOAD_SIZE?: string;
    ADMIN_EMAIL?: string;
    ADMIN_PASSWORD?: string;
  }
}

