'use client';

import { useQueryClient } from '@tanstack/react-query';
import { type MeResponse, Permission } from '@wacrm/shared';
import {
  Building2,
  Handshake,
  Keyboard,
  LogOut,
  Monitor,
  Moon,
  Settings,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import { useTheme } from 'next-themes';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { api } from '@/lib/api';
import { useAuthStore } from '@/lib/auth-store';
import { handleApiError } from '@/lib/forms';
import { queryKeys, useCan, useMembers } from '@/lib/queries';

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('') || '?';

export function UserMenu({ me, onShortcuts }: { me: MeResponse; onShortcuts?: () => void }) {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const queryClient = useQueryClient();
  const canReply = useCan(Permission.INBOX_REPLY);
  const members = useMembers(Boolean(me.currentOrg) && canReply);
  const mine = members.data?.find((m) => m.userId === me.user.id);

  const setAvailable = async (available: boolean) => {
    try {
      await api('/automation/me/availability', { method: 'PATCH', body: { available } });
      await queryClient.invalidateQueries({ queryKey: queryKeys.members });
    } catch (err) {
      handleApiError(err);
    }
  };

  const logout = async () => {
    try {
      await api('/auth/logout', { method: 'POST', auth: false });
    } finally {
      useAuthStore.getState().setAccessToken(null);
      queryClient.clear();
      router.replace('/login');
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="rounded-full"
          aria-label={`Account menu, ${initials(me.user.name)}`}
        >
          <Avatar className="size-8">
            <AvatarFallback aria-hidden>{initials(me.user.name)}</AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>
          <div className="truncate">{me.user.name}</div>
          <div className="truncate text-xs font-normal text-muted-foreground">{me.user.email}</div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {mine && (
          <>
            <DropdownMenuCheckboxItem
              checked={mine.available}
              onCheckedChange={(v) => void setAvailable(Boolean(v))}
            >
              Available for new conversations
            </DropdownMenuCheckboxItem>
            <DropdownMenuSeparator />
          </>
        )}
        {!me.impersonation && me.partner && (
          <DropdownMenuItem asChild>
            <Link href="/partner">
              <Handshake className="size-4" aria-hidden /> Partner console
            </Link>
          </DropdownMenuItem>
        )}
        {!me.impersonation && me.platformAdmin && (
          <DropdownMenuItem asChild>
            <Link href="/admin">
              <Building2 className="size-4" aria-hidden /> Platform admin
            </Link>
          </DropdownMenuItem>
        )}
        <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
          Theme
        </DropdownMenuLabel>
        <DropdownMenuRadioGroup value={theme ?? 'system'} onValueChange={setTheme}>
          <DropdownMenuRadioItem value="light">
            <Sun className="size-4" aria-hidden /> Light
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="dark">
            <Moon className="size-4" aria-hidden /> Dark
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="system">
            <Monitor className="size-4" aria-hidden /> System
          </DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/settings/security">
            <ShieldCheck className="size-4" aria-hidden /> Security
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/settings">
            <Settings className="size-4" aria-hidden /> Settings
          </Link>
        </DropdownMenuItem>
        {onShortcuts && (
          <DropdownMenuItem onSelect={onShortcuts}>
            <Keyboard className="size-4" aria-hidden /> Keyboard shortcuts
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => void logout()}>
          <LogOut className="size-4" aria-hidden /> Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
