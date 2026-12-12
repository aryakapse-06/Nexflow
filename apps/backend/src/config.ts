import dotenv from "dotenv";
dotenv.config({ quiet: true });

export const JWT_SECRET = process.env.JWT_SECRET;
