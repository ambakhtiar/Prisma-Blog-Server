import express, { NextFunction, Request, Response } from "express";
import { PostController } from "./post.controller";
import auth, { UserRole } from "../../middlewares/auth";

const router = express.Router();

router.get("/", PostController.getAllPost);
router.get("/:postId", PostController.getPostById);
router.post("/", auth(UserRole.USER), PostController.createPost)

export const postRouter = router; 