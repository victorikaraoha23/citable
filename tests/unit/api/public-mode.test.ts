import { describe, expect, it } from "vitest";
import { POST as ask } from "@/app/api/ask/route";
import { POST as addSource } from "@/app/api/sources/route";
import { GET as listGaps } from "@/app/api/gaps/route";
import { GET as getBrief } from "@/app/api/brief/route";
import { POST as approveDraft } from "@/app/api/drafts/approve/route";

const jsonRequest = (body: unknown) => new Request("http://localhost/api", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

describe("temporary unauthenticated API mode", () => {
  it("requires a workspace when asking a question", async () => {
    const response = await ask(jsonRequest({ question: "How do I start?" }));
    expect(response.status).toBe(400);
  });

  it("requires a workspace when adding a source", async () => {
    const response = await addSource(jsonRequest({ title: "Guide", kind: "md", content: "Hello" }));
    expect(response.status).toBe(400);
  });

  it("requires a workspace when listing gaps", async () => {
    const response = await listGaps(new Request("http://localhost/api/gaps"));
    expect(response.status).toBe(400);
  });

  it("requires a workspace when loading the brief", async () => {
    const response = await getBrief(new Request("http://localhost/api/brief"));
    expect(response.status).toBe(400);
  });

  it("requires a workspace when approving a draft", async () => {
    const response = await approveDraft(jsonRequest({ draftId: "draft-id" }));
    expect(response.status).toBe(400);
  });
});
