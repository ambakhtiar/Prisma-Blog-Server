import express, { NextFunction, Request, Response } from "express";
import { PostController } from "./post.controller";
import auth, { UserRule } from "../../middlewares/auth";

const router = express.Router();

router.get("/", PostController.getAllPost);
router.post("/", auth(UserRule.USER), PostController.createPost)

export const postRouter = router; 