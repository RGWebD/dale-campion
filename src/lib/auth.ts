import { getIdentity } from "../../cursor/identity.js";

export async function requireWriter(request: Request): Promise<Response | null> {
  const identity = await getIdentity(request);
  if (!identity.verified) {
    return Response.json({ error: "Sign in to edit the archive." }, { status: 401 });
  }
  if ("kind" in identity && identity.kind === "key") {
    return Response.json({ error: "This archive can only be edited by a signed-in person." }, { status: 403 });
  }
  return null;
}
