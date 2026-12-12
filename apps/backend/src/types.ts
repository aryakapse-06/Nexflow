import { z } from "zod";

export const SignupSchema = z.object({
    username: z.string().min(3).max(12),
    email: z.email().transform(value => value.toLowerCase()),
    password: z.string().min(12).max(128),
})

export const SigninSchema = z.object({
    email: z.email().transform(value => value.toLowerCase()),
    password: z.string().min(1).max(128),
})

export const CredentialSchema = z.object({
    title: z.string(),
    platform: z.literal("telegram"),
    data: z.object({
        apikey : z.string().optional(),
        accessToken: z.string().optional(),
        privateKey : z.string().optional()
    })
})