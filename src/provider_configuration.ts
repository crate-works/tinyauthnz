import Koa from "koa";
import { type Configuration } from "oidc-provider";

import _SqliteAdapter from "./sqlite_adapter.js";
import database from "./database.js";

function _pkceRequired(_a: any, _b: any) {
  return false;
}

function findAccount(_ctx: Koa.Context, id: string) {
  if (id) {
    // return database.prepare(`SELECT username FROM users`).get()
    const query = database.prepare(
      "SELECT username FROM users WHERE username = ?",
    );
    const result = query.get(id);

    if (!result) {
      throw new Error("account not found");
    }

    return {
      accountId: result.username,
      async claims() {
        console.log('claims called')
        return {
          sub: result.username,
        };
      },
    };
  } else {
    return {};
  }
}

// TODO: custom error page
export default {
  findAccount,
  // refer to the documentation for other available configuration
  // TODO: sqlite adapter
  // adapter: SqliteAdapter,
  clients: [
    {
      // TODO: get id and secret from env
      client_id: "authnz",
      client_secret: "authnz",
      redirect_uris: [
        "http://localhost:8080/oauth/callback",
      ],
      response_types: ["code"],
      grant_types: ["authorization_code", "refresh_token"],
      token_endpoint_auth_method: "client_secret_basic",
      claims_supported: [ ]
    },
    {
      client_id: "oni",
      redirect_uris: ["http://localhost:5173/auth/callback"],
      post_logout_redirect_uris: ["http://localhost:5173/"],
      response_types: ["code"],
      grant_types: ["authorization_code", "refresh_token"],
      token_endpoint_auth_method: "none",
    },    
  ],
  // claims: {
  //   openid: ['sub']
  // },
  // TODO:
  // jwks,
  clientBasedCORS() {
    return true;
  },
  interactions: {
    url(_ctx: any, interaction: { uid: any }) {
      return `/interaction/${interaction.uid}`;
    },
  },
  features: {
    devInteractions: { enabled: false },
  },
} as Configuration;
