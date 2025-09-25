import connectDB from "./DB/connection.js";
import authRoutes from "./modules/authModule/auth.controller.js";
import messageRoutes from "./modules/messageModule/message.controller.js";
import userRoutes from "./modules/userModule/user.controller.js";
import { NotFoundException } from "./utils/exceptions.js";
import morgan from "morgan";
import chalk from "chalk";
import cors from "cors";


const bootstrap = async (app, express) => {
  const port = process.env.PORT;
  //console.log(Number(process.env.PORT));
  app.use(cors());
  app.use(express.json());
  app.use(morgan('combined'))
  await connectDB();

  app.use("/users", userRoutes);
  app.use("/auth", authRoutes);
  app.use("/messages", messageRoutes);

  app.use("/uploads", express.static("./uploads"));

  app.all("{/*s}", (req, res, next) => {
    return next(new NotFoundException());
  });
  app.use((err, req, res, next) => {
    console.log(err.stack);

    res.status(err.cause || 500).json({
      errMsg: err.message || "Internal Server Error",
      status: err.cause || 500,
    });
  });

  app.listen(port, () => {
    console.log(chalk.yellow.italic.bold(`Server started on port`, port));
  });

  const cb = (err, name) => {
    if (err) {
      return false;
    } else {
      return name;
    }
  };
};

export default bootstrap;
