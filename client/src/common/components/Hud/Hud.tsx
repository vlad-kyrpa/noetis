import { ButtonVariant, Icon, IconButton } from 'myralios-ui';
import type { ReactElement } from 'react';
import type { HudAction } from '../Layout/types';
import './Hud.css';

interface HudProps<TActionId extends string> {
  actions: readonly HudAction<TActionId>[];
  activeAction?: TActionId;
}

interface HudButtonProps<TActionId extends string> {
  action: HudAction<TActionId>;
  activeAction?: TActionId;
}

// Renders supplied primary navigation actions for the application shell.
export const Hud = <TActionId extends string>({
  actions,
  activeAction,
}: HudProps<TActionId>): ReactElement => (
  <nav aria-label="Primary navigation" className="hud">
    {actions.map((action) => (
      <HudButton action={action} activeAction={activeAction} key={action.id} />
    ))}
  </nav>
);

// Renders an icon-only navigation control; the library button keeps the readable name and tooltip.
const HudButton = <TActionId extends string>({
  action,
  activeAction,
}: HudButtonProps<TActionId>): ReactElement => {
  const ActionIcon = action.icon;
  const isActive = activeAction === action.id;

  return (
    <IconButton
      aria-current={isActive ? 'page' : undefined}
      className="hud-button"
      icon={
        <Icon>
          <ActionIcon />
        </Icon>
      }
      label={action.label}
      onClick={action.onClick}
      variant={ButtonVariant.Ghost}
    />
  );
};
