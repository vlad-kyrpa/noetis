import { CalendarDays, ListTodo, NotebookPen, WalletCards } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Button, ButtonVariant, Icon, Size } from 'myralios-ui';
import type { ReactElement } from 'react';
import { useNavigate } from 'react-router-dom';
import { routes } from '../../routes';
import './HomePage.css';

// One home shortcut: its icon (the same as the area's navigation item), wording and create page.
interface HomeAction {
  readonly icon: LucideIcon;
  readonly label: string;
  readonly route: string;
}

// The quick starts the home page offers, in display order.
const HOME_ACTIONS: readonly HomeAction[] = [
  { icon: NotebookPen, label: 'New note', route: routes.notes.create },
  { icon: ListTodo, label: 'New task', route: routes.tasks.create },
  { icon: WalletCards, label: 'New expense', route: routes.expenses.create },
  { icon: CalendarDays, label: 'New event', route: routes.calendar.create },
];

/**
 * The landing page: a centred two-by-two grid of outlined squares, one per area, each opening the
 * form that starts a new record there.
 */
export function HomePage(): ReactElement {
  const navigate = useNavigate();

  return (
    <section aria-label="Home" className="home-page">
      <div className="home-tiles">
        {HOME_ACTIONS.map(({ icon: ActionIcon, label, route }) => (
          <Button
            className="home-tile"
            key={route}
            onClick={() => void navigate(route)}
            variant={ButtonVariant.Secondary}
          >
            <span className="home-tile-content">
              <Icon size={Size.Lg}>
                <ActionIcon />
              </Icon>
              {label}
            </span>
          </Button>
        ))}
      </div>
    </section>
  );
}
