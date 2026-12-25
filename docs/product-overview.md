# Citable product overview

## Product definition

Citable is a website knowledge-base and AI support platform. A business connects its existing support information—website pages, help content, policies, product details, FAQs, and documents—to a workspace. Citable makes that information searchable through an AI assistant that responds with evidence and citations.

Citable also identifies questions that its current knowledge cannot answer reliably. Those questions become knowledge gaps that the business can review and resolve.

## Target customer

The primary customer is a small business or software company that:

- Has recurring customer questions.
- Has useful information spread across a website, documents, FAQs, or internal support material.
- Wants a self-service support experience without maintaining a large support operation.
- Needs visibility into missing or unclear documentation.

The product should be understandable to a non-technical business owner. Avoid making setup depend on understanding embeddings, vector databases, prompts, or retrieval pipelines.

## Core user journey

1. A user signs in and creates or selects a workspace for one website/business.
2. The user adds website pages, documents, Markdown, or text to the workspace.
3. Citable processes and indexes the content.
4. The user configures the assistant and the website widget.
5. A visitor asks a question through the widget.
6. Citable retrieves relevant passages and answers with validated citations.
7. If the evidence is insufficient, Citable gives a safe response and records a knowledge gap.
8. The business reviews the gap and any suggested draft.
9. The business approves useful content before it is added to the knowledge base.

## Product boundaries

- One workspace represents one website/business knowledge identity.
- Sources inside a workspace belong to that workspace and must never be mixed with another workspace's content.
- Multiple sources are expected within a workspace.
- The website widget is a delivery channel for public-facing knowledge, not a separate knowledge base.
- The assistant should answer from business evidence, not invent company policies, prices, product features, or commitments.
- AI-generated drafts are proposals. Human approval is required before they become trusted knowledge.
- Citable is not intended to autonomously take actions on behalf of a business.

## Differentiating workflow

The product's value is the complete feedback loop:

**Import knowledge → answer with evidence → detect missing information → review gaps → approve improvements.**

A generic chatbot can return an answer. Citable should also help the business understand where its knowledge base is incomplete.

## Product principles

1. **Grounded responses:** Prefer a clear refusal or escalation over unsupported claims.
2. **Traceability:** Show the source passages behind answers.
3. **Isolation:** Keep each workspace's data separate.
4. **Human control:** Do not publish generated knowledge without approval.
5. **Simple operations:** Hide infrastructure details from ordinary users.
6. **Cost awareness:** Use bounded ingestion, retrieval, and request limits.
7. **Incremental delivery:** Improve the existing product before adding unrelated product categories.
