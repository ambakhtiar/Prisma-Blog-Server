import { Request, Response } from "express";
import { PostService } from "./post.services";
import { PostStatus } from "../../../generated/prisma/enums";
import paginationSortingHelpers from "../../helpers/paginationSortingHelpers";
import { UserRole } from "../../middlewares/auth";


const createPost = async (req: Request, res: Response) => {
    try {
        const user = req.user;
        if (!user) {
            return res.status(400).json({
                message: "Unauthorize"
            });
        }
        console.log(user);
        const result = await PostService.createPost(req.body, user.id);
        res.status(201).json(result);
    } catch (e) {
        console.error("Error creating post:", e);
        res.status(400).json({ error: "Failed to create post" });
    }
}

const getPostById = async (req: Request, res: Response) => {
    try {
        const { postId } = req.params;
        if (!postId) {
            return res.status(400).json({ message: "Post Id required!" });
        }
        const result = await PostService.getPostById(postId);

        if (!result) {
            return res.status(404).json({ message: "Post not found" });
        }
        return res.status(200).json(result);
    } catch (err: any) {
        console.error(err);

        if (err.message === "Post not found" || err.message === "Id is invalid") {
            return res.status(404).json({ message: "Post not found" });
        }
        return res.status(500).json({ message: "Internal server error" });
    }
};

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

        const { page, limit, skip, sortBy, sortOrder } = paginationSortingHelpers(req.query);

        const result = await PostService.getAllPost({ search: searchString, tags, isFeatured, status, authorId, page, limit, skip, sortBy, sortOrder });
        res.status(200).json(result);
    } catch (e) {
        console.error("Error getting post:", e);
        res.status(400).json({ error: "Failed to get post" });
    }
}

const getMyPosts = async (req: Request, res: Response) => {
    try {
        const user = req.user;
        if (!user) {
            throw new Error("Unauthorized access");
        }
        const result = await PostService.getMyPosts(user.id);
        res.status(201).json(result);
    } catch (err) {
        const errorMessage = (err instanceof Error) ? err.message : "Comment delete failed";
        res.status(401).json({
            error: errorMessage,
            details: err
        })
    }
}

const updatePost = async (req: Request, res: Response) => {
    try {
        const user = req.user;
        if (!user) {
            throw new Error("Unauthorized access");
        }
        const { postId } = req.params;
        const isAdmin = user.role === UserRole.ADMIN;

        const result = await PostService.updatePost(postId as string, user.id, req.body, isAdmin);
        res.status(201).json(result);
    } catch (err) {
        const errorMessage = (err instanceof Error) ? err.message : "Post Update failed";
        res.status(401).json({
            error: errorMessage,
            details: err
        })
    }
}

const deletePost = async (req: Request, res: Response) => {
    try {
        const user = req.user;
        if (!user) {
            throw new Error("Unauthorized access");
        }
        const { postId } = req.params;
        const isAdmin = user.role === UserRole.ADMIN;

        const result = await PostService.deletePost(postId as string, user.id, isAdmin);
        res.status(201).json(result);
    } catch (err) {
        const errorMessage = (err instanceof Error) ? err.message : "Post delete failed";
        res.status(401).json({
            error: errorMessage,
            details: err
        })
    }
}

const getStats = async (req: Request, res: Response) => {
    try {
        const result = await PostService.getStats();
        res.status(201).json(result);
    } catch (err) {
        const errorMessage = (err instanceof Error) ? err.message : "Get Stats failed";
        res.status(401).json({
            error: errorMessage,
            details: err
        })
    }
}

export const PostController = {
    createPost,
    getPostById,
    getAllPost,
    getMyPosts,
    updatePost,
    deletePost,
    getStats
}