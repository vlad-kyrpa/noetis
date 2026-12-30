import { CalendarDays, House, ListTodo, Menu, NotebookPen, WalletCards } from 'lucide-react';
import { useMemo, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { routes } from '../../../routes';
import { useLayout } from '../../hooks/useLayout';
import { findAppArea } from '../../navigation/app-area';
import { resolveRouteValue } from '../../navigation/route-tree';
import { AppArea } from '../../navigation/types';
import './Layout.css';
import { ContextAddButton } from '../ContextAddButton/ContextAddButton';
import type { AddActionTrees } from '../ContextAddButton/types';
import { Hud } from '../Hud/Hud';
import type { HudAction } from './types';

interface LayoutProps {
  // Built at the composition root, so common layout code never imports feature modules.
  addActionTrees: AddActionTrees;
  children: ReactNode;
}

// Combines page content, the persistent HUD, and the contextual add bookmark into one shell.
export const Layout = ({ addActionTrees, children }: LayoutProps) => {
  const layoutScale = useLayout();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const layoutHudActions: readonly HudAction<AppArea>[] = useMemo(
    () => [
      { id: AppArea.Home, label: 'Home', icon: House, onClick: () => navigate(routes.home) },
      {
        id: AppArea.Tasks,
        label: 'Tasks',
        icon: ListTodo,
        onClick: () => navigate(routes.tasks.root),
      },
      {
        id: AppArea.Notes,
        label: 'Notes',
        icon: NotebookPen,
        onClick: () => navigate(routes.notes.root),
      },
      {
        id: AppArea.Expenses,
        label: 'Expenses',
        icon: WalletCards,
        onClick: () => navigate(routes.expenses.root),
      },
      {
        id: AppArea.Calendar,
        label: 'Calendar',
        icon: CalendarDays,
        onClick: () => navigate(routes.calendar.root),
      },
      { id: AppArea.Menu, label: 'Menu', icon: Menu, onClick: () => navigate(routes.menu) },
    ],
    [navigate],
  );

  const activeArea = findAppArea(pathname);
  const addAction =
    activeArea === undefined
      ? null
      : (resolveRouteValue({ node: addActionTrees[activeArea], pathname }) ?? null);

  return (
    <div className="layout" data-layout-scale={layoutScale}>
      <Hud actions={layoutHudActions} activeAction={activeArea} />
      <ContextAddButton action={addAction} />
      <main className="layout-content">{children}</main>
    </div>
  );
};
