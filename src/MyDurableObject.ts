export class MyDurableObject implements DurableObject {
  constructor(private state: DurableObjectState, private env: Env) {}

  async fetch(req: Request): Promise<Response> {
    if (req.method === "POST") {
      const { payload } = await req.json<any>();
      console.log(`👉 Processing in DO ${this.state.id.toString()}:`, payload);

      // Persist for debugging
      await this.state.storage.put(Date.now().toString(), payload);

      return new Response("Processed");
    }

    if (req.method === "GET") {
      // Debug: list all messages for this user
      const entries = await this.state.storage.list();
      return new Response(JSON.stringify([...entries.values()]), {
        headers: { "Content-Type": "application/json" },
      });
    }

    return new Response("Method not allowed", { status: 405 });
  }
}
