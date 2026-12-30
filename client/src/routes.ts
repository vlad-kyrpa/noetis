export const routes = {
  home: '/',
  login: '/login',
  register: '/register',
  menu: '/menu',
  calendar: {
    root: '/calendar',
    week: '/calendar/week',
    month: '/calendar/month',
    create: '/calendar/new',
    details: '/calendar/events/:eventId',
  },
  tasks: {
    root: '/tasks',
    views: '/tasks/views',
    // `day`, `week`, `all` and `new` are reserved; custom view ids are UUIDs, so none collide.
    list: '/tasks/views/:viewId',
    createView: '/tasks/views/new',
    editView: '/tasks/views/:viewId/edit',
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
    editView: '/notes/views/:viewId/edit',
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
    editView: '/expenses/views/:viewId/edit',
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
  editView: 'views/:viewId/edit',
  search: 'search',
  task: ':taskId',
  view: 'views/:viewId',
};

// Path segments of the nested notes routes, relative to `routes.notes.root`.
export const NOTES_CHILD_PATHS = {
  createNote: 'new',
  createView: 'views/new',
  editView: 'views/:viewId/edit',
  note: ':noteId',
  search: 'search',
  view: 'views/:viewId',
};

// Path segments of the nested expenses routes, relative to `routes.expenses.root`.
export const EXPENSES_CHILD_PATHS = {
  createExpense: 'new',
  createView: 'views/new',
  editView: 'views/:viewId/edit',
  expense: ':expenseId',
  search: 'search',
  view: 'views/:viewId',
};
