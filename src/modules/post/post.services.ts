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

const getMyPosts = async (authorId: string) => {
    // if post status is banned/inactive, then not show post.
    await prisma.user.findUniqueOrThrow({
        where: {
            id: authorId,
            status: "ACTIVE"
        },
        select: {
            id: true
        }
    })

    const result = await prisma.post.findMany({
        where: {
            authorId
        },
        orderBy: {
            createdAt: "desc"
        },
        include: {
            _count: {
                select: {
                    comments: true
                }
            },
            comments: true,
        }
    })

    const totalPost = await prisma.post.aggregate({
        where: {
            authorId
        },
        _count: {
            id: true
        }
    })

    return {
        totalPost,
        data: result
    }
}

const updatePost = async (postId: string, authorId: string, data: Partial<Post>, isAdmin: boolean) => {
    const postData = await prisma.post.findUniqueOrThrow({
        where: {
            id: postId
        },
        select: {
            id: true,
            authorId: true
        }
    })

    if (!isAdmin && postData.authorId !== authorId) {
        throw new Error("You are not owner the post !")
    }

    delete data.views;
    delete data.authorId;
    delete data.createdAt;

    if (!isAdmin) {
        delete data.isFeatured
    }

    const result = await prisma.post.update({
        where: {
            id: postId
        },
        data
    })

    return result;
}

const deletePost = async (postId: string, authorId: string, isAdmin: boolean) => {
    const postData = await prisma.post.findUniqueOrThrow({
        where: {
            id: postId
        },
        select: {
            id: true,
            authorId: true
        }
    })

    if (!isAdmin && postData.authorId !== authorId) {
        throw new Error("You are not owner the post !")
    }

    return await prisma.post.delete({
        where: {
            id: postId
        }
    })
}

const getStats = async () => {
    return await prisma.$transaction(async (tx) => {

        const [totalUser, adminCount, userCount, totalPost, publishedPost, draftPost, archiveddPost, totalComment, approvedComment, totalViews] =
            await Promise.all([
                await tx.user.count(),
                await tx.user.count({ where: { role: "ADMIN" } }),
                await tx.user.count({ where: { role: "USER" } }),
                await tx.post.count(),
                await tx.post.count({ where: { status: PostStatus.PUBLISHED } }),
                await tx.post.count({ where: { status: PostStatus.DRAFT } }),
                await tx.post.count({ where: { status: PostStatus.ARCHIVED } }),
                await tx.comment.count(),
                await tx.comment.count({ where: { status: CommentStatus.APPROVED } }),
                await tx.post.aggregate({ _sum: { views: true } })
            ]);

        return {
            totalUser,
            adminCount,
            userCount,
            totalPost,
            publishedPost,
            draftPost,
            archiveddPost,
            totalComment,
            approvedComment,
            totalViews: totalViews._sum.views
        }
    })
}

export const PostService = {
    createPost,
    getPostById,
    getAllPost,
    getMyPosts,
    updatePost,
    deletePost,
    getStats
}