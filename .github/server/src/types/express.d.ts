import "express";

declare global {
  namespace Express {
    interface Request {
      auth?: {
        sub: string;
        role: "OWNER" | "TENANT";
        mustChangePassword: boolean;
      };
    }
  }
}

export {};
