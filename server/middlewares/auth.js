import jwt from "jsonwebtoken";
import User from "../models/User.js";

export const protect = async (req, res, next) => {
  const authorization = req.headers.authorization;
  const bearerToken =
    typeof authorization === "string"
      ? authorization.match(/^Bearer\s+(.+)$/i)?.[1]?.trim()
      : null;
  const token = bearerToken || authorization;
  if (!token) {
    return res
      .status(401)
      .json({ success: false, message: "not authorized!" });
  }
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);

    if (
      typeof payload !== "object" ||
      typeof payload.userId !== "string" ||
      !payload.userId
    ) {
      return res
        .status(401)
        .json({ success: false, message: "not authorized!" });
    }

    const user = await User.findById(payload.userId).select("-password");
    if (!user) {
      return res
        .status(401)
        .json({ success: false, message: "not authorized!" });
    }

    req.user = user;
    next();
  } catch {
    return res
      .status(401)
      .json({ success: false, message: "not authorized!" });
  }
};
