import express, { Router } from "express";
import { commentController } from "./comment.controller";
import auth, { UserRole } from "../../middlewares/auth";

const router = express.Router();

router.get("/author/:authorId", commentController.getCommentsByAuthorId);
router.get("/:commentId", commentController.getCommentById);

router.post("/", auth(UserRole.USER, UserRole.ADMIN), commentController.createComment);
router.patch("/:commentId", auth(UserRole.USER, UserRole.ADMIN), commentController.updateComment);
router.delete("/:commentId", auth(UserRole.USER, UserRole.ADMIN), commentController.deleteComment);


export const commentRouter: Router = router;