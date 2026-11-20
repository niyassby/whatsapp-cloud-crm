'use client';

import { useQueryClient } from '@tanstack/react-query';
import type { AuthTokensResponse, MeResponse } from '@wacrm/shared';
import { Building2 } from 'lucide-react';
import { useState } from 'react';
import { EmptyState } from '@/components/patterns/states';
import { Button } from '@/components/ui/button';
import { api, setSession } from '@/lib/api';
import { handleApiError } from '@/lib/forms';
import { CreateOrgDialog } from './create-org-dialog';

/** Shown when the session has no active org (e.g. the user was removed from it). */
export function NoOrg({ me }: { me: MeResponse }) {
  const queryClient = useQueryClient();
  const [creating, setCreating] = useState(false);

  const switchTo = async (orgId: string) => {
    try {
      setSession(
        await api<AuthTokensResponse>('/auth/switch-org', { method: 'POST', body: { orgId } }),
      );
      await queryClient.resetQueries();
    } catch (err) {
      handleApiError(err);
    }
  };

  return (
    <>
      <EmptyState
        icon={Building2}
        title={me.orgs.length ? 'Choose a workspace' : 'You are not in a workspace'}
        description={
          me.orgs.length
            ? 'Pick a workspace to continue.'
            : 'Create a workspace, or ask a teammate to invite you to theirs.'
        }
        action={
          <div className="flex w-full max-w-xs flex-col gap-2">
            {me.orgs.map((org) => (
              <Button key={org.id} variant="secondary" onClick={() => void switchTo(org.id)}>
                {org.name}
              </Button>
            ))}
            <Button onClick={() => setCreating(true)}>Create a workspace</Button>
          </div>
        }
      />
      <CreateOrgDialog
        open={creating}
        onOpenChange={setCreating}
        onCreated={(id) => void switchTo(id)}
      />
    </>
  );
}
