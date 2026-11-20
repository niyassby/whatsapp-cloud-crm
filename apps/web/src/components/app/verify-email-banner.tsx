'use client';

import { MailWarning } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';
import { handleApiError } from '@/lib/forms';
import { Banner } from './banner';

export function VerifyEmailBanner({ email }: { email: string }) {
  const [sending, setSending] = useState(false);

  const resend = async () => {
    setSending(true);
    try {
      await api('/auth/resend-verification', { method: 'POST' });
      toast.success(`Verification email sent to ${email}`);
    } catch (err) {
      handleApiError(err);
    } finally {
      setSending(false);
    }
  };

  return (
    <Banner
      icon={MailWarning}
      dismissKey="verify-email"
      action={
        <Button
          variant="link"
          size="sm"
          className="h-auto p-0 text-inherit underline"
          loading={sending}
          onClick={() => void resend()}
        >
          Resend email
        </Button>
      }
    >
      Confirm your email address ({email}) to keep your account secure.
    </Banner>
  );
}
