import { Post, PostStatus } from "../../../generated/prisma/client";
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

const getAllPost = async (payload: {
    search: string | undefined,
    tags: string[] | [],
    isFeatured: boolean | undefined,
    status: PostStatus | undefined,
    authorId: string | undefined
}) => {
    const { search, tags, isFeatured, status, authorId } = payload;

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
        where: {
            // multiple filter or nothing filter handle in thisn way
            AND: andConditions
        }
    });
    return allPost;
}

export const PostService = {
    createPost,
    getAllPost
}