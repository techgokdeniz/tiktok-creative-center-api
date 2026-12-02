import fetch from "node-fetch";
import crypto from "node:crypto";

const SIGN_SECRET = "A7B&9z#1G6$2K@8M!3";
const WEBID_ENDPOINT = "https://mcs-sg.tiktokv.com/v1/user/webid";
const WEBID_APP_ID = 345918;
const WEBID_PAGE_URL =
  "https://ads.tiktok.com/business/creativecenter/inspiration/topads/pc/en";

export const DEFAULT_USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

/**
 * Requests an anonymous web id from TikTok.
 *
 * @param {string} userAgent
 * @returns {Promise<string>}
 */
export async function getWebId(userAgent = DEFAULT_USER_AGENT) {
  const resp = await fetch(WEBID_ENDPOINT, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      app_id: WEBID_APP_ID,
      url: WEBID_PAGE_URL,
      user_agent: userAgent,
      referer: "",
      user_unique_id: "",
    }),
  });

  if (!resp.ok) {
    throw new Error(`Failed to get web id (HTTP ${resp.status}).`);
  }

  const json = await resp.json();

  if (!json.web_id) {
    throw new Error("Failed to get web id.");
  }

  return json.web_id;
}

/**
 * @typedef {Object} SignParams
 * @property {string} anonymous-user-id
 * @property {number} timestamp
 * @property {string} user-sign
 * @property {string=} web-id
 */

/**
 * Builds the signature headers expected by the Creative Center API.
 *
 * @param {string} userId v4 uuid identifying the anonymous user
 * @param {string=} webId id returned by getWebId
 * @returns {SignParams}
 */
export function generateParams(userId = crypto.randomUUID(), webId) {
  const timestamp = Math.floor(Date.now() / 1000);
  const hash = crypto
    .createHash("md5")
    .update(`${SIGN_SECRET}-${webId || userId}-${timestamp}`)
    .digest("hex");

  let userSign = "";
  for (let i = 0; i < 16; i++) {
    userSign += (parseInt(hash[i], 16) ^ parseInt(hash[i + 16], 16)).toString(
      16
    );
  }

  return {
    "anonymous-user-id": userId,
    timestamp,
    "user-sign": userSign,
    ...(webId ? { "web-id": webId } : {}),
  };
}
