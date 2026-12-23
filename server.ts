import Koa from "koa";
import "reflect-metadata";
import { koaBody } from "koa-body";
import serve from "koa-static";
import mount from "koa-mount";
import session from "koa-session";
import cors from "@koa/cors";
import views from "@ladjs/koa-views";
import readline from "node:readline/promises";
import fs from "node:fs";

import config from "./src/config";
import router from "./src/routes";
import { provider } from "./src/oidc_provider";
import { database, migrate, seed } from "./src/database";

const app = new Koa();

if (!process.env.SESSION_SECRET) throw new Error("must set SESSION_SECRET");

// trust x-forwarded-* headers, so /oidc/.well-known/configuration shows the correct URLs in production
if (process.env.NODE_ENV == "production") app.proxy = true;

app.keys = [process.env.SESSION_SECRET];

app.use(
  session(
    {
      maxAge: 86400000,
      overwrite: true /** (boolean) can overwrite or not (default true) */,
      renew: true /** (boolean) renew session when session is nearly expired, so we can always keep user logged in. (default is false)*/,
      // TODO: set this back to true and give instructions on setting up https in dev
      signed: true,
      secure: false /** (boolean) secure cookie*/,
      sameSite:
        "Strict" /** (string) session cookie sameSite options (default null, do not provide this key if you are not restricting sameSite) */,
    },
    app,
  ),
);
app.use(serve("assets"));
app.use(views("./views", { extension: "pug" }));
app.use(cors());
app.use(async function (ctx, next) {
  ctx.state = {
    session: ctx.session,
    currentPath: ctx.path,
    appName: config.appName,
    appNameShort: config.appNameShort,
  };
  return next();
});
app.use(router.routes()).use(router.allowedMethods());

app.use(mount("/oidc", provider));

if (!fs.existsSync("db.sqlite") && process.env.NODE_ENV === "development") {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  let answer = await rl.question(`Do you want to seed the database with example data? [yes/no] `)
  database.open();
  if (answer == "yes") {
    seed();
  }
  rl.close();
} else {
  database.open();
  migrate();
}

app.listen(3001);

console.log(`Listening on http://localhost:3001`)