import { Router, type IRouter } from "express";
import { LoginBody } from "@workspace/api-zod";
import { APP_EMAIL, APP_PASSWORD, APP_USERNAME } from "../lib/config";

const router: IRouter = Router();

router.post("/login", (req, res) => {
  const parsed = LoginBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid email or password format" });
    return;
  }
  const { email, password } = parsed.data;

  // Per spec: just verify the email is well-formed (Zod did that),
  // and verify the password matches APP_PASSWORD.
  if (password !== APP_PASSWORD) {
    res.status(401).json({ error: "Incorrect password" });
    return;
  }

  const session = req.session as {
    authenticated?: boolean;
    email?: string;
    username?: string;
  };
  session.authenticated = true;
  session.email = email;
  session.username = APP_USERNAME;

  res.json({ email, username: APP_USERNAME });
});

router.post("/logout", (req, res) => {
  req.session?.destroy(() => {
    res.clearCookie("connect.sid");
    res.json({ message: "Logged out" });
  });
});

router.get("/session", (req, res) => {
  const session = req.session as {
    authenticated?: boolean;
    email?: string;
    username?: string;
  };
  if (session?.authenticated) {
    res.json({
      authenticated: true,
      user: {
        email: session.email || APP_EMAIL,
        username: session.username || APP_USERNAME,
      },
    });
    return;
  }
  res.json({ authenticated: false });
});

export default router;
