import type { HttpValidationIssues } from '../../../common/api/types';
import { fail, ok } from '../../../common/result/result';
import type { Result } from '../../../common/result/types';
import { validateEventInput } from '../api/validators';
import type { EventSavePlan, PlanEventSaveParams } from '../types';
import { listSaveScopes, toEventInput, toEventUpdate } from './event-draft';

/**
 * Decides what pressing Save does. Fields are checked against the narrowest allowed scope first,
 * so the user is not asked a question about an event that cannot be saved.
 */
export const planEventSave = ({
  draft,
  earliestRepeatStart,
  event,
  timeZone,
}: PlanEventSaveParams): Result<EventSavePlan, HttpValidationIssues> => {
  const input = toEventInput({ draft, savedEvent: event, timeZone });
  const scopes = listSaveScopes({ draft, event, timeZone });
  const [narrowestScope] = scopes;
  const narrowestUpdate = toEventUpdate({ input, scope: narrowestScope });
  const issues = validateEventInput({ earliestRepeatStart, input: narrowestUpdate.event });

  return Object.keys(issues).length > 0
    ? fail(issues)
    : ok({ input, isScopeAsked: event.repeat !== null, scopes });
};
