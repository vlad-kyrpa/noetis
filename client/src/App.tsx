import type { ReactElement } from 'react';
import { BrowserRouter, Outlet, Route, Routes } from 'react-router-dom';
import { ADD_ACTION_TREES } from './app/add-action-tree';
import {
  authApi,
  authClient,
  authSession,
  backendClientFactory,
  regionalClock,
  regionalSettings,
} from './app/composition';
import { BackendClientProvider } from './common/backend-client/BackendClientProvider';
import { Layout } from './common/components/Layout/Layout';
import { HomePage } from './common/pages/HomePage';
import { MenuPage } from './common/pages/MenuPage';
import { RegionalProvider } from './common/regional/RegionalProvider';
import { RedirectIfAuthenticated } from './modules/auth/components/RedirectIfAuthenticated';
import { RequireAuth } from './modules/auth/components/RequireAuth';
import { AuthProvider } from './modules/auth/context/AuthProvider';
import { PreferencesProvider } from './modules/preferences/components/PreferencesProvider';
import { LoginPage } from './modules/auth/pages/LoginPage';
import { RegisterPage } from './modules/auth/pages/RegisterPage';
import { CalendarPage } from './modules/calendar/pages/CalendarPage';
import { CalendarRedirect } from './modules/calendar/pages/CalendarRedirect';
import { CreateEventPage } from './modules/calendar/pages/CreateEventPage';
import { EventDetailsPage } from './modules/calendar/pages/EventDetailsPage';
import { CalendarPeriodKind } from './modules/calendar/types';
import { CreateNotePage } from './modules/notes/pages/CreateNotePage';
import { NoteDetailsPage } from './modules/notes/pages/NoteDetailsPage';
import { CreateNoteViewPage } from './modules/notes/pages/CreateNoteViewPage';
import { EditNoteViewPage } from './modules/notes/pages/EditNoteViewPage';
import { NoteSearchResultsPage } from './modules/notes/pages/NoteSearchResultsPage';
import { ViewNotesPage } from './modules/notes/pages/ViewNotesPage';
import { NotesPage } from './modules/notes/pages/NotesPage';
import { CreateTaskPage } from './modules/tasks/pages/CreateTaskPage';
import { CreateTaskViewPage } from './modules/tasks/pages/CreateTaskViewPage';
import { EditTaskViewPage } from './modules/tasks/pages/EditTaskViewPage';
import { SearchResultsPage } from './modules/tasks/pages/SearchResultsPage';
import { TaskDetailsPage } from './modules/tasks/pages/TaskDetailsPage';
import { TasksPage } from './modules/tasks/pages/TasksPage';
import { ViewTasksPage } from './modules/tasks/pages/ViewTasksPage';
import { CreateExpensePage } from './modules/expenses/pages/CreateExpensePage';
import { CreateExpenseViewPage } from './modules/expenses/pages/CreateExpenseViewPage';
import { EditExpenseViewPage } from './modules/expenses/pages/EditExpenseViewPage';
import { ExpenseDetailsPage } from './modules/expenses/pages/ExpenseDetailsPage';
import { ExpenseSearchResultsPage } from './modules/expenses/pages/ExpenseSearchResultsPage';
import { ExpensesPage } from './modules/expenses/pages/ExpensesPage';
import { ViewExpensesPage } from './modules/expenses/pages/ViewExpensesPage';
import { EXPENSES_CHILD_PATHS, NOTES_CHILD_PATHS, TASKS_CHILD_PATHS, routes } from './routes';

// Wires the providers and the route table; theme tokens come from the global stylesheets.
function App(): ReactElement {
  return (
    <AuthProvider authApi={authApi} authClient={authClient} session={authSession}>
      <BackendClientProvider factory={backendClientFactory}>
        <RegionalProvider clock={regionalClock} settings={regionalSettings}>
          <BrowserRouter>
            <Routes>
              <Route
                element={
                  <Layout addActionTrees={ADD_ACTION_TREES}>
                    <Outlet />
                  </Layout>
                }
              >
                <Route element={<RedirectIfAuthenticated />}>
                  <Route element={<LoginPage />} path={routes.login} />
                  <Route element={<RegisterPage />} path={routes.register} />
                </Route>
                <Route
                  element={
                    <RequireAuth>
                      <PreferencesProvider browserSettings={regionalSettings}>
                        <Outlet />
                      </PreferencesProvider>
                    </RequireAuth>
                  }
                >
                  <Route element={<HomePage />} index />
                  {/* The static `views/new` outranks `views/:viewId`. */}
                  <Route element={<TasksPage />} path={routes.tasks.root}>
                    <Route element={<SearchResultsPage />} path={TASKS_CHILD_PATHS.search} />
                    <Route element={<CreateTaskViewPage />} path={TASKS_CHILD_PATHS.createView} />
                    <Route element={<CreateTaskPage />} path={TASKS_CHILD_PATHS.createTask} />
                    <Route element={<ViewTasksPage />} path={TASKS_CHILD_PATHS.view} />
                    <Route element={<EditTaskViewPage />} path={TASKS_CHILD_PATHS.editView} />
                    <Route element={<TaskDetailsPage />} path={TASKS_CHILD_PATHS.task} />
                  </Route>
                  <Route element={<NotesPage />} path={routes.notes.root}>
                    <Route element={<NoteSearchResultsPage />} path={NOTES_CHILD_PATHS.search} />
                    <Route element={<CreateNoteViewPage />} path={NOTES_CHILD_PATHS.createView} />
                    <Route element={<CreateNotePage />} path={NOTES_CHILD_PATHS.createNote} />
                    <Route element={<ViewNotesPage />} path={NOTES_CHILD_PATHS.view} />
                    <Route element={<EditNoteViewPage />} path={NOTES_CHILD_PATHS.editView} />
                    <Route element={<NoteDetailsPage />} path={NOTES_CHILD_PATHS.note} />
                  </Route>
                  <Route element={<ExpensesPage />} path={routes.expenses.root}>
                    <Route
                      element={<ExpenseSearchResultsPage />}
                      path={EXPENSES_CHILD_PATHS.search}
                    />
                    <Route
                      element={<CreateExpenseViewPage />}
                      path={EXPENSES_CHILD_PATHS.createView}
                    />
                    <Route
                      element={<CreateExpensePage />}
                      path={EXPENSES_CHILD_PATHS.createExpense}
                    />
                    <Route element={<ViewExpensesPage />} path={EXPENSES_CHILD_PATHS.view} />
                    <Route element={<EditExpenseViewPage />} path={EXPENSES_CHILD_PATHS.editView} />
                    <Route element={<ExpenseDetailsPage />} path={EXPENSES_CHILD_PATHS.expense} />
                  </Route>
                  <Route element={<CalendarRedirect />} path={routes.calendar.root} />
                  <Route
                    element={<CalendarPage kind={CalendarPeriodKind.Week} />}
                    path={routes.calendar.week}
                  />
                  <Route
                    element={<CalendarPage kind={CalendarPeriodKind.Month} />}
                    path={routes.calendar.month}
                  />
                  <Route element={<CreateEventPage />} path={routes.calendar.create} />
                  <Route element={<EventDetailsPage />} path={routes.calendar.details} />
                  <Route element={<MenuPage />} path={`${routes.menu}/*`} />
                </Route>
              </Route>
            </Routes>
          </BrowserRouter>
        </RegionalProvider>
      </BackendClientProvider>
    </AuthProvider>
  );
}

export default App;
