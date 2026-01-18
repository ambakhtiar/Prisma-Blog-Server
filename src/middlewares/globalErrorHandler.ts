import { NextFunction, Request, Response } from "express"
import { Prisma } from "../../generated/prisma/client";

function errorHandler(err: any, req: Request, res: Response, next: NextFunction) {
    let statusCode = 500;
    let errorMessage = "Internal Server Error !";
    let errorDetails = err;

    if (err instanceof Prisma.PrismaClientValidationError) {
        statusCode = 400;
        errorMessage = "You provide incorrect Feild type or Missing Feilds";
    }
    else if (err instanceof Prisma.PrismaClientKnownRequestError) {
        if (err.code === "P2025") {
            statusCode = 400;
            errorMessage = "Required feild missing or mistakes";
        } else if (err.code === "P2002") {
            statusCode = 400;
            errorMessage = "Duplicate key error !";
        } else if (err.code === "P2003") {
            statusCode = 400;
            errorMessage = "Foreign key constraint failed !";
        }
    }
    else if (err instanceof Prisma.PrismaClientInitializationError) {
        if (err.errorCode === "P1000") {
            statusCode = 401;
            errorMessage = "Authentication Error !"
        } else if (err.errorCode === "P1001") {
            statusCode = 401;
            errorMessage = "Cannot reach database server !"
        }
    }
    else if (err instanceof Prisma.PrismaClientUnknownRequestError) {
        statusCode = 500;
        errorMessage = "Error occured during query execution.";
    }
    else if (err instanceof Prisma.PrismaClientRustPanicError) {
        statusCode = 101;
        errorMessage = "Often related to connection issues or environment limitations";
    }

    res.status(statusCode)
    res.json({
        message: errorMessage,
        error: errorDetails
    })
}

export default errorHandler;
