import { createFileRoute, redirect } from "@tanstack/react-router";

// The site lists groups only. Old /canais links land on the groups page.
export const Route = createFileRoute("/canais")({
  beforeLoad: () => {
    throw redirect({ to: "/grupos", statusCode: 301 });
  },
});
