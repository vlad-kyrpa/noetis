import { useCallback, useMemo } from 'react';
import type { ReactElement } from 'react';
import { useModuleClient } from '../../../../common/backend-client/useModuleClient';
import { viewsClientModule } from '../../api/views-client';
import { useViewForm } from '../../hooks/useViewForm';
import type { ViewInput } from '../../types';
import { toViewFormValues } from '../../view-form-values';
import { ViewForm } from '../ViewForm/ViewForm';
import type { EditViewFormProps } from './types';

// The view form prefilled with a saved view; its type stays what it is.
export function EditViewForm({ onCancel, onSaved, view }: EditViewFormProps): ReactElement {
  const viewsClient = useModuleClient(viewsClientModule);
  const types = useMemo(() => [view.type], [view.type]);
  const saveView = useCallback(
    (input: ViewInput) => viewsClient.update({ id: view.id, input }),
    [view.id, viewsClient],
  );
  const form = useViewForm({ initialValues: toViewFormValues(view), onSaved, saveView, types });

  return <ViewForm form={form} onCancel={onCancel} submitLabel="Save" submittingLabel="Saving…" />;
}
