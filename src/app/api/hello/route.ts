// GET /api/hello: ポータル自身の Hello World(Route Handler)
export function GET() {
  return Response.json({ service: "loan-portal-service", message: "Hello, World" });
}
