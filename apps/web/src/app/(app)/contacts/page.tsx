'use client';

import { Permission } from '@wacrm/shared';
import { ContactsTable } from '@/components/contacts/contacts-table';
import { ImportDialog } from '@/components/contacts/import-dialog';
import { JobsPanel } from '@/components/contacts/jobs-panel';
import { NewContactDialog } from '@/components/contacts/new-contact-dialog';
import { PageHeader } from '@/components/patterns/page-header';
import { useCan } from '@/lib/queries';

export default function ContactsPage() {
  const canManage = useCan(Permission.CONTACTS_MANAGE);
  const canWrite = useCan(Permission.CONTACTS_WRITE);
  return (
    <div className="flex h-full min-h-[32rem] flex-col">
      <PageHeader
        title="Contacts"
        description="Everyone you have talked to, with their consent on record."
        className="mb-4"
        actions={
          <>
            {canManage && <ImportDialog />}
            {canWrite && <NewContactDialog />}
          </>
        }
      />
      {canManage && <JobsPanel />}
      <ContactsTable />
    </div>
  );
}
