import { Request, Response } from "express";
import { PostService } from "./post.services";
import { PostStatus } from "../../../generated/prisma/enums";


const createPost = async (req: Request, res: Response) => {
    try {
        if (!req.user) {
            return res.status(400).json({
                message: "Unauthorize"
            });
        }
        console.log(req.user);
        const result = await PostService.createPost(req.body, req.user.id);
        res.status(201).json(result);
    } catch (e) {
        console.error("Error creating post:", e);
        res.status(400).json({ error: "Failed to create post" });
    }
}

const getAllPost = async (req: Request, res: Response) => {
    try {
        // console.log(req.headers);
        const { search } = req.query;
        const searchString = typeof search === "string" ? search : undefined;
        const tags = req.query.tags ? (req.query.tags as string).split(",") : [];
        // only true or false
        const isFeatured = req.query.isFeatured ? req.query.isFeatured === "true"
            ? true
            : req.query.isFeatured === "false" ? false : undefined
            : undefined;
        const status = req.query.status as PostStatus | undefined;
        const authorId = req.query.authorId as string | undefined;

        const result = await PostService.getAllPost({ search: searchString, tags, isFeatured, status, authorId });
        res.status(200).json(result);
    } catch (e) {
        console.error("Error getting post:", e);
        res.status(400).json({ error: "Failed to get post" });
    }
}

export const PostController = {
    createPost,
    getAllPost,
}