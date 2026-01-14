import { CommentStatus, Post, PostStatus } from "../../../generated/prisma/client";
import { PostWhereInput } from "../../../generated/prisma/models";
import { prisma } from "../../lib/prisma";

const createPost = async (data: Omit<Post, 'id' | 'createdAt' | 'updatedAt' | 'authorId'>, userId: string) => {
    const result = await prisma.post.create({
        data: {
            ...data,
            authorId: userId
        }
    });
    return result;
}

const getPostById = async (postId: string) => {
    try {
        const result = await prisma.$transaction(async (tx) => {
            await tx.post.update({
                where: { id: postId },
                data: { views: { increment: 1 } },
            });

            const postData = tx.post.findUnique({
                where: { id: postId },
                include: {
                    comments: {
                        where: {
                            parentId: null,
                            status: CommentStatus.APPROVED
                        },
                        orderBy: { createdAt: "desc" },
                        include: {
                            replies: {
                                where: {
                                    status: CommentStatus.APPROVED
                                },
                                orderBy: { createdAt: "asc" },
                                include: {
                                    replies: {
                                        where: {
                                            status: CommentStatus.APPROVED
                                        },
                                        orderBy: { createdAt: "asc" },
                                    }
                                }
                            }
                        }
                    },
                    _count: {
                        select: {
                            comments: true
                        }
                    }
                }
            });
            return postData;
        });

        return result;
    } catch (error: any) {
        if (error.code === "P2025") {
            // Prisma error for "Record not found"
            throw new Error("Post not found");
        }
        throw error;
    }
};

const getAllPost = async (payload: {
    search: string | undefined,
    tags: string[] | [],
    isFeatured: boolean | undefined,
    status: PostStatus | undefined,
    authorId: string | undefined,
    page: number,
    limit: number,
    skip: number,
    sortBy: string,
    sortOrder: string,
}) => {
    const { search, tags, isFeatured, status, authorId, page, limit, skip, sortBy, sortOrder } = payload;

    const andConditions: PostWhereInput[] = [];
    if (search) {
        andConditions.push(// OR: means, match anyone like title or content or ....
            {
                OR: [
                    {
                        title: {
                            contains: search as string,
                            mode: "insensitive"
                        }
                    },
                    {
                        content: {
                            contains: search as string,
                            mode: "insensitive"
                        }
                    },
                    {
                        tags: {
                            has: search as string
                        }
                    }
                ]
            })
    }
    if (tags.length > 0) {
        andConditions.push({
            tags: {
                hasEvery: tags
            }
        })
    }
    if (typeof isFeatured === "boolean") {
        andConditions.push({
            isFeatured
        })
    }
    if (status) {
        andConditions.push({
            status
        })
    }
    if (authorId) {
        andConditions.push({
            authorId
        })
    }

    const allPost = await prisma.post.findMany({
        take: limit,
        skip,
        where: {
            AND: andConditions // multiple filter or nothing filter handle in thisn way
        },
        orderBy: {
            [sortBy]: sortOrder
        },
        include: {
            _count: {
                select: {
                    comments: true
                }
            },
            comments: true,
        }
    });

    const totalPost = await prisma.post.count({
        where: {
            AND: andConditions
        }
    });
    return {
        pagination: {
            totalPost,
            page,
            limit,
            totalPages: Math.ceil(totalPost / limit)
        },
        data: allPost,
    };
}

export const PostService = {
    createPost,
    getPostById,
    getAllPost
}