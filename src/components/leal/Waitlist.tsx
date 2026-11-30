import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getPublicConfig, joinWaitlist } from "@/lib/leal.functions";

export function Waitlist() {
  const cfg = useServerFn(getPublicConfig);
  const join = useServerFn(joinWaitlist);
  const { data } = useQuery({ queryKey: ["public-config"], queryFn: () => cfg() });
  const [contact, setContact] = useState("");
  if (!data?.full) return null;
  return (
    <div className="rounded-lg border border-gerar bg-gerar/10 p-5 text-center">
      <p className="font-display text-xl tracking-wide">Vagas esgotadas, entre na lista de espera</p>
      <form
        className="mx-auto mt-3 flex max-w-sm gap-2"
        onSubmit={async (e) => {
          e.preventDefault();
          await join({ data: { contact } });
          setContact("");
          toast.success("Você está na lista de espera!");
        }}
      >
        <Input value={contact} onChange={(e) => setContact(e.target.value)} placeholder="Seu WhatsApp ou @" />
        <Button type="submit" disabled={contact.length < 3}>ENTRAR</Button>
      </form>
    </div>
  );
}
