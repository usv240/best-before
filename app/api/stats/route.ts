import { connection } from "next/server";
import { callBackend } from "../../../lib/backend";

export async function GET() {
  await connection();
  return callBackend("/rest/rpc/fridge_stats", { method: "POST", body: {} });
}
