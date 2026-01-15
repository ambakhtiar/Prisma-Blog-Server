import { CommentStatus } from "../../../generated/prisma/enums"
import { prisma } from "../../lib/prisma"

const createComment = async (payload: {
    content: string,
    authorId: string,
    postId: string,
    parentId: string,
}) => {
    await prisma.post.findUniqueOrThrow({
        where: {
            id: payload.postId
        }
    })

    if (payload.parentId) {
        await prisma.comment.findUniqueOrThrow({
            where: {
                id: payload.parentId
            }
        })
    }

    const result = await prisma.comment.create({
        data: payload
    })
    return result;
}

const getCommentById = async (commentId: string) => {
    return await prisma.comment.findUnique({
        where: {
            id: commentId
        },
        include: {
            post: true
        }
    })
}

const getCommentsByAuthor = async (authorId: string) => {
    return await prisma.comment.findMany({
        where: {
            authorId: authorId
        },
        orderBy: { createdAt: "desc" },
        include: {
            post: {
                select: {
                    id: true,
                    title: true
                }
            }
        },
    })
}

const deleteComment = async (commentId: string, authorId: string) => {
    const commentData = await prisma.comment.findFirst({
        where: {
            id: commentId,
            authorId
        },
        select: {
            id: true
        }
    })

    if (!commentData) {
        throw new Error("You have not permitted!")
    }

    return prisma.comment.delete({
        where: {
            id: commentData.id
        }
    })
}

const updateComment = async (commentId: string, authorId: string, data: { content?: string, status?: CommentStatus }) => {
    const commentData = await prisma.comment.findFirst({
        where: {
            id: commentId,
            authorId
        },
        select: {
            id: true
        }
    })

    if (!commentData) {
        throw new Error("You have not permitted!")
    }

    return await prisma.comment.update({
        where: {
            id: commentData.id,
            authorId
        },
        data
    })
}

const moderateComment = async (id: string, data: { status: CommentStatus }) => {
    const commentData = await prisma.comment.findUniqueOrThrow({
        where: {
            id
        },
        select: {
            id: true,
            status: true
        }
    })

    if (commentData.status === data.status) {
        throw new Error(`Your provided data (${data.status}) is already up to date !`)
    }

    return prisma.comment.update({
        where: {
            id
        },
        data
    })
}

export const commentService = {
    createComment,
    getCommentById,
    getCommentsByAuthor,
    updateComment,
    deleteComment,
    moderateComment,
}