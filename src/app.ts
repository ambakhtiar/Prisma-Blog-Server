import express, { Application } from "express";
import { postRouter } from "./modules/post/post.router";
import { toNodeHandler } from "better-auth/node";
import { auth } from "./lib/auth";
import cors from "cors";
import { commentRouter } from "./modules/comment/comment.route";
import errorHandler from "./middlewares/globalErrorHandler";
import { notFound } from "./middlewares/notFound";


const app: Application = express();
app.use(express.json());
app.use(cors({
    origin: process.env.APP_URL || "http://localhost:5000",
    credentials: true
}))
app.all('/api/auth/*splat', toNodeHandler(auth));

app.use("/posts", postRouter);
app.use("/comments", commentRouter);



app.get('/', (req, res) => {
    res.send("Hello World!")
})

app.use(notFound)
app.use(errorHandler);

export default app;