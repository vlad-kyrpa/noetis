import { ArrowLeft } from 'lucide-react';
import { Icon, Inline, LinkUnderline, Link, Space, Stack } from 'myralios-ui';
import type { ReactElement } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { SearchQueryChips } from '../../../../common/components/SearchQueryChips/SearchQueryChips';
import type { PanelHeaderProps } from './types';
import './PanelHeader.css';

const BACK_LABEL = 'Back';

// Top of a task list panel: optional back link, title (or period header), actions slot, and
// the applied search with its ✕.
export function PanelHeader({
  actions,
  backTo,
  onClearSearch,
  search,
  title,
}: PanelHeaderProps): ReactElement {
  return (
    <Stack as="header" className="panel-header" gap={Space.S3} px={Space.S4} py={Space.S3}>
      <Inline gap={Space.S3} wrap={false}>
        {backTo !== null && (
          <Link
            aria-label={BACK_LABEL}
            as={RouterLink}
            title={BACK_LABEL}
            to={backTo}
            underline={LinkUnderline.None}
          >
            <Icon>
              <ArrowLeft />
            </Icon>
          </Link>
        )}
        <div className="panel-header-title">{title}</div>
        {actions}
      </Inline>
      {search !== null && <SearchQueryChips onClear={onClearSearch} query={search} />}
    </Stack>
  );
}
