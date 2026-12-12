import { authMiddleware } from "../middleware/auth.js";
import { Router } from "express";
import { signinController, signupController, getMe, logout } from "../controller/authController.js";

const authRouter: Router = Router();

authRouter.post("/signup", signupController);
authRouter.post("/signin", signinController);
authRouter.get("/me", authMiddleware, getMe);
authRouter.post("/logout", logout);


export default authRouter