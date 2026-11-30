export const routes = {
  home: '/',
  login: '/login',
  register: '/register',
  menu: '/menu',
  tasks: {
    root: '/tasks',
    views: '/tasks/views',
    // `day`, `week`, `all` and `new` are reserved; custom view ids are UUIDs, so none collide.
    list: '/tasks/views/:viewId',
    createView: '/tasks/views/new',
    search: '/tasks/search',
    create: '/tasks/new',
    // `search` and `new` are static siblings, so they outrank `:taskId`.
    details: '/tasks/:taskId',
  },
  notes: {
    root: '/notes',
    views: '/notes/views',
    // `all` and `new` are reserved; custom view ids are UUIDs, so none collide.
    list: '/notes/views/:viewId',
    createView: '/notes/views/new',
    search: '/notes/search',
    create: '/notes/new',
    // `search` and `new` are static siblings, so they outrank `:noteId`.
    details: '/notes/:noteId',
  },
  expenses: {
    root: '/expenses',
    views: '/expenses/views',
    // `day`, `week`, `month`, `year`, `all` and `new` are reserved; custom view ids are UUIDs.
    list: '/expenses/views/:viewId',
    createView: '/expenses/views/new',
    search: '/expenses/search',
    create: '/expenses/new',
    // `search` and `new` are static siblings, so they outrank `:expenseId`.
    details: '/expenses/:expenseId',
  },
};

// Path segments of the nested tasks routes, relative to `routes.tasks.root`.
export const TASKS_CHILD_PATHS = {
  createTask: 'new',
  createView: 'views/new',
  search: 'search',
  task: ':taskId',
  view: 'views/:viewId',
};

// Path segments of the nested notes routes, relative to `routes.notes.root`.
export const NOTES_CHILD_PATHS = {
  createNote: 'new',
  createView: 'views/new',
  note: ':noteId',
  search: 'search',
  view: 'views/:viewId',
};

// Path segments of the nested expenses routes, relative to `routes.expenses.root`.
export const EXPENSES_CHILD_PATHS = {
  createExpense: 'new',
  createView: 'views/new',
  expense: ':expenseId',
  search: 'search',
  view: 'views/:viewId',
};
