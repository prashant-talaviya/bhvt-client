// Test-only adapter for exercising the sibling project's real NextRequest dispatcher.
const path = require("node:path"),
  http = require("node:http");
const backend = require("node:module").createRequire(
  path.resolve("../bhavyta-backend/package.json"),
);
backend("tsx/cjs");
const { MongoMemoryReplSet } = backend("mongodb-memory-server-core");
const { NextRequest } = backend("next/server");
const { randomBytes } = require("node:crypto");
async function start() {
  const db = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  Object.assign(process.env, {
    NODE_ENV: "test",
    MONGODB_URI: db.getUri(),
    JWT_ACCESS_SECRET: randomBytes(40).toString("hex"),
    JWT_REFRESH_SECRET: randomBytes(40).toString("hex"),
    BACKEND_URL: "http://localhost:3310",
    FRONTEND_URL: "http://localhost:3311",
    TRUST_PROXY: "false",
    ADMIN_EMAIL: "support@example.org",
    RAZORPAY_KEY_ID: "",
    ORDER_MESSAGE_URL: "",
  });
  const { dispatch } = backend("./middleware/dispatch.ts"),
    { connect } = backend("./lib/mongodb.ts"),
    { Admin } = backend("./models/accounts.ts"),
    { mail } = backend("./lib/email.ts");
  // Simulate Cloudinary only. The request parser, file checks and asset persistence run unchanged.
  Object.assign(process.env, {
    CLOUDINARY_CLOUD_NAME: "test-cloud",
    CLOUDINARY_API_KEY: "test",
    CLOUDINARY_API_SECRET: "fixture-only",
  });
  backend("cloudinary").v2.uploader.upload = async (_data, options) => ({
    public_id: options.public_id,
    secure_url:
      "https://res.cloudinary.com/test-cloud/image/upload/" + options.public_id,
  });
  await connect();
  const { Banner } = backend("./models/catalog.ts");
  await Banner.insertMany(
    ["one", "two"].map((word, i) => ({
      title: "Test campaign " + word,
      image: "bhavyta/banner-" + word,
      ...(i
        ? {
            desktopPosition: "right",
            mobilePosition: "top",
            mobileImage: "bhavyta/phone-two",
          }
        : {}),
      priority: 2 - i,
      url: "/shop",
      start: new Date(0),
      end: new Date("2099-01-01"),
    })),
  );
  await Admin.create({
    email: "staff@example.org",
    password: await backend("bcrypt").hash("fixture-only-password", 10),
    role: "ADMIN",
  });
  await Admin.create({
    email: "owner@example.org",
    password: await backend("bcrypt").hash("fixture-only-password", 10),
    role: "SUPER_ADMIN",
  });
  let code, guestCode;
  mail.send = async (to, s, text) => {
    if (to === "guest@example.org") guestCode = text.match(/\d{6}/)?.[0];
    if (to === "buyer@example.org") code = text.match(/\d{6}/)?.[0];
  };
  http
    .createServer(async (req, res) => {
      if (req.url === "/ready") return res.end("ok");
      if (req.url === "/guest-code") return res.end(guestCode);
      if (req.url === "/test-code") return res.end(code);
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      const response = await dispatch(
        new NextRequest("http://localhost:3310" + req.url, {
          method: req.method,
          headers: req.headers,
          body: chunks.length ? Buffer.concat(chunks) : undefined,
        }),
      );
      response.headers.forEach((value, key) => {
        if (key !== "set-cookie") res.setHeader(key, value);
      });
      res.setHeader("set-cookie", response.headers.getSetCookie());
      res.writeHead(response.status);
      res.end(Buffer.from(await response.arrayBuffer()));
    })
    .listen(3310, "127.0.0.1");
}
start();
