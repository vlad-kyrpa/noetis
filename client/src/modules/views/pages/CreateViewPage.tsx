import type { ReactElement } from 'react';
import { useModuleClient } from '../../../common/backend-client/useModuleClient';
import { viewsClientModule } from '../api/views-client';
import { ViewForm } from '../components/ViewForm/ViewForm';
import { ViewFormPanel } from '../components/ViewFormPanel/ViewFormPanel';
import { useViewForm } from '../hooks/useViewForm';
import type { CreateViewPageProps } from '../types';
import { createBlankViewFormValues } from '../view-form-values';

// Area-agnostic "create view" page. The owning area passes the allowed types and decides what
// happens after creating or cancelling, so notes and expenses can mount it unchanged.
export function CreateViewPage({ onCancel, onCreated, types }: CreateViewPageProps): ReactElement {
  const viewsClient = useModuleClient(viewsClientModule);
  const form = useViewForm({
    initialValues: createBlankViewFormValues(types),
    onSaved: onCreated,
    saveView: viewsClient.create,
    types,
  });

  return (
    <ViewFormPanel heading="Create view">
      <ViewForm
        form={form}
        onCancel={onCancel}
        submitLabel="Create view"
        submittingLabel="Creating…"
      />
    </ViewFormPanel>
  );
}
