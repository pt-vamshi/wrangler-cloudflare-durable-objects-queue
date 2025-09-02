import { MyDurableObject } from "./MyDurableObject";

export default {
  // Producer: accept HTTP requests, enqueue
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    const userId = url.searchParams.get("userId");
    if (!userId) {
      return new Response("Missing userId", { status: 400 });
    }

    const body = await req.text();

    await env.MESSAGES_QUEUE.send({
      userId,
      payload: body || null,
    });

    console.log("✅ Enqueued:", { userId, payload: body });

    return new Response("Message enqueued");
  },

  // Consumer: process queue messages, route to DOs
  async queue(batch: MessageBatch<any>, env: Env): Promise<void> {
    for (const message of batch.messages) {
      try {
        const { userId, payload } = message.body;
        console.log("⬇️ Dequeued:", { userId, payload });

        const durableObjectId = env.MY_DO_NAMESPACE.idFromName(userId);
        const stub = env.MY_DO_NAMESPACE.get(durableObjectId);

        const resp = await stub.fetch("https://do/", {
          method: "POST",
          body: JSON.stringify({ payload }),
        });

        console.log("✔ Routed to DO:", userId, "Response:", await resp.text());

        message.ack();
      } catch (err) {
        console.error("❌ Failed to process message:", err);
      }
    }
  },
} satisfies ExportedHandler<Env>;

// Export DO so Wrangler recognizes it
export { MyDurableObject };
