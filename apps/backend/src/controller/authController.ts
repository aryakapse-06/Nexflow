import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import type { Request, Response, CookieOptions } from "express";
import jwt from "jsonwebtoken";
import { records } from "@repo/db";
import { JWT_SECRET } from "../config.js";
import { SigninSchema, SignupSchema } from "../types.js";

function deriveKey(password: string, salt: string): Promise<Buffer> {
    return new Promise((resolve, reject) => {
        scrypt(password, salt, 64, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 }, (error, key) => {
            if (error) reject(error);
            else resolve(key);
        });
    });
}

function cookieOptions(): CookieOptions {
    const secure = process.env.NODE_ENV === "production";
    return { httpOnly: true, secure, sameSite: secure ? "none" : "lax", path: "/" };
}

function startSession(res: Response, user: { id: string; email: string; username: string }, status: number) {
    const { id, email, username } = user;
    const token = jwt.sign({ userId: id, email, type: "session" }, JWT_SECRET!, { expiresIn: "7d" });
    res.cookie("sessionToken", token, { ...cookieOptions(), maxAge: 7 * 24 * 60 * 60 * 1000 });
    return res.status(status).json({ id, email, username });
}

export async function signupController(req: Request, res: Response) {
    const input = SignupSchema.safeParse(req.body);
    if (!input.success) return res.status(400).json({ message: "Enter a valid username, email and password" });

    try {
        const { username, email, password } = input.data;
        const salt = randomBytes(16).toString("hex");
        const key = await deriveKey(password, salt);
        const user = await records.user.create({
            data: { username, email, passwordHash: salt + ":" + key.toString("hex") },
        });
        return startSession(res, { id: user.id, email, username }, 201);
    } catch (error) {
        if (error && typeof error === "object" && "code" in error && error.code === 11000) {
            return res.status(409).json({ message: "An account already uses this email" });
        }
        return res.status(500).json({ message: "Unable to sign up" });
    }
}

export async function signinController(req: Request, res: Response) {
    const input = SigninSchema.safeParse(req.body);
    if (!input.success) return res.status(401).json({ message: "Invalid email or password" });

    try {
        const { email, password } = input.data;
        const user = await records.user.findFirst({ where: { email } });
        const [salt, expected] = (user?.passwordHash ?? "").split(":");
        const key = await deriveKey(password, salt || "00000000000000000000000000000000");
        const stored = Buffer.from(expected ?? "", "hex");
        if (!user || stored.length !== key.length || !timingSafeEqual(stored, key)) {
            return res.status(401).json({ message: "Invalid email or password" });
        }
        return startSession(res, { id: user.id, email, username: user.username }, 200);
    } catch {
        return res.status(500).json({ message: "Unable to sign in" });
    }
}

export async function getMe(req: Request, res: Response) {
    const user = await records.user.findFirst({
        where: { id: req.user!.id },
        select: { id: true, email: true, username: true },
    });
    if (!user) return res.status(401).json({ message: "Authentication required" });
    return res.json(user);
}

export function logout(_req: Request, res: Response) {
    res.clearCookie("sessionToken", cookieOptions());
    return res.json({ message: "Signed out" });
}
