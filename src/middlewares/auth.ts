import { NextFunction, Request, Response } from "express";
import { auth as betterAuth } from "../lib/auth";

export enum UserRole {
    USER = "USER",
    ADMIN = "ADMIN"
}

declare global {
    namespace Express {
        interface Request {
            user?: {
                id: string;
                email: string;
                name: string;
                role: string;
                emailVeriication: boolean;
            }
        }
    }
}

const auth = (...rules: UserRole[]) => {
    return async (req: Request, res: Response, next: NextFunction) => {
        // get  user session 
        const session = await betterAuth.api.getSession({
            headers: req.headers as any
        })
        // console.log(session);

        if (!session) {
            return res.status(403).json({
                success: false,
                message: "You are not authorizes!"
            })
        }

        if (!session.user.emailVerified) {
            return res.status(403).json({
                success: false,
                message: "Required email verification!"
            })
        }

        req.user = {
            id: session.user.id,
            email: session.user.email,
            name: session.user.name,
            role: session.user.role as string,
            emailVeriication: session.user.emailVerified
        }

        if (rules.length && !rules.includes(req.user.role as UserRole)) {
            return res.status(403).json({
                success: false,
                message: "Forbidden! Access Denied!"
            })
        }

        next();
    }
}

export default auth;