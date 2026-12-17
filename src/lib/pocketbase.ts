import PocketBase from "pocketbase";

const pocketbaseUrl = process.env.NEXT_PUBLIC_POCKETBASE_URL;

if (!pocketbaseUrl) {
  throw new Error("NEXT_PUBLIC_POCKETBASE_URL is not configured.");
}

const pb = new PocketBase(pocketbaseUrl);

export default pb;
