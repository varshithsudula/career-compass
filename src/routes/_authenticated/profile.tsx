import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { PageHeader, Panel, RouteError, RouteNotFound } from "@/components/app-bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { profileQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({ meta: [{ title: "Profile — SkillBridge" }, { name: "robots", content: "noindex" }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(profileQuery),
  component: ProfilePage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function ProfilePage() {
  const { data: profile } = useSuspenseQuery(profileQuery);
  const { user } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const [name, setName] = useState(profile?.display_name ?? "");
  const [role, setRole] = useState(profile?.target_role ?? "");

  const save = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("profiles")
        .upsert({ id: user.id, display_name: name.trim(), target_role: role.trim(), updated_at: new Date().toISOString() });
      if (error) throw error;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["profile"] });
      toast.success("Profile saved.");
    },
    onError: () => toast.error("We couldn't save your profile. Please try again."),
  });

  return (
    <>
      <PageHeader step="Account" title="Profile" text="Your name and the role you're aiming for." />
      <Panel className="max-w-lg">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            save.mutate();
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="email">Email</Label>
            <Input id="email" value={user.email} disabled />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="name">Name</Label>
            <Input id="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={100} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="target">Target role</Label>
            <Input
              id="target"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder="e.g. Full-stack Developer"
              maxLength={150}
            />
          </div>
          <Button type="submit" disabled={save.isPending}>
            Save profile
          </Button>
        </form>
      </Panel>
    </>
  );
}
