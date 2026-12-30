import {
  index,
  integer,
  primaryKey,
  sqliteTable,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core';

/** Stores account credentials separately from the public user representation. */
export const users = sqliteTable(
  'users',
  {
    id: text('id').primaryKey(),
    username: text('username').notNull(),
    email: text('email').notNull(),
    passwordHash: text('password_hash').notNull(),
    passwordSalt: text('password_salt').notNull(),
    createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
    updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull(),
  },
  (table) => [
    uniqueIndex('users_username_unique').on(table.username),
    uniqueIndex('users_email_unique').on(table.email),
  ],
);

/** Stores revocable sessions without exposing refresh tokens through user records. */
export const userRefreshTokens = sqliteTable(
  'user_refresh_tokens',
  {
    sessionId: text('session_id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    refreshToken: text('refresh_token').notNull(),
    createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
    expiresAt: integer('expires_at', { mode: 'timestamp_ms' }).notNull(),
  },
  (table) => [index('user_refresh_tokens_user_id_index').on(table.userId)],
);

/** Stores user-created labels shared by every feature. */
export const tags = sqliteTable(
  'tags',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    label: text('label').notNull(),
    createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
  },
  (table) => [uniqueIndex('tags_user_label_unique').on(table.userId, table.label)],
);
/** Stores saved views over one supported record type. */
export const views = sqliteTable(
  'views',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    type: text('type', { enum: ['note', 'expense', 'task'] }).notNull(),
    title: text('title').notNull(),
    createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
    updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull(),
  },
  (table) => [
    uniqueIndex('views_user_type_title_unique').on(table.userId, table.type, table.title),
  ],
);
/** Associates saved views with their public tag labels through durable tag records. */
export const viewTags = sqliteTable(
  'view_tags',
  {
    viewId: text('view_id')
      .notNull()
      .references(() => views.id, { onDelete: 'cascade' }),
    tagId: text('tag_id')
      .notNull()
      .references(() => tags.id, { onDelete: 'cascade' }),
  },
  (table) => [primaryKey({ columns: [table.viewId, table.tagId] })],
);
/** Stores durable note content. */
export const notes = sqliteTable(
  'notes',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    body: text('body').notNull(),
    createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
    updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull(),
  },
  (table) => [
    index('notes_title_index').on(table.title),
    index('notes_user_updated_at_id_index').on(table.userId, table.updatedAt, table.id),
  ],
);
/** Stores task content and its lifecycle state. */
export const tasks = sqliteTable(
  'tasks',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    description: text('description'),
    dueTo: text('due_to'),
    status: text('status', { enum: ['undone', 'inProgress', 'done'] }).notNull(),
    createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
    updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull(),
  },
  (table) => [
    index('tasks_title_index').on(table.title),
    index('tasks_status_index').on(table.status),
    index('tasks_user_updated_at_id_index').on(table.userId, table.updatedAt, table.id),
  ],
);
/** Associates tasks with any number of reusable user tags. */
export const taskTags = sqliteTable(
  'task_tags',
  {
    taskId: text('task_id').notNull().references(() => tasks.id, { onDelete: 'cascade' }),
    tagId: text('tag_id').notNull().references(() => tags.id, { onDelete: 'cascade' }),
  },
  (table) => [primaryKey({ columns: [table.taskId, table.tagId] })],
);
/** Associates notes with labels without duplicating label text. */
export const noteTags = sqliteTable(
  'note_tags',
  {
    noteId: text('note_id')
      .notNull()
      .references(() => notes.id, { onDelete: 'cascade' }),
    tagId: text('tag_id')
      .notNull()
      .references(() => tags.id, { onDelete: 'cascade' }),
  },
  (table) => [primaryKey({ columns: [table.noteId, table.tagId] })],
);
/** Associates notes with tasks. */
export const noteTasks = sqliteTable(
  'note_tasks',
  {
    noteId: text('note_id')
      .notNull()
      .references(() => notes.id, { onDelete: 'cascade' }),
    taskId: text('task_id')
      .notNull()
      .references(() => tasks.id, { onDelete: 'cascade' }),
  },
  (table) => [primaryKey({ columns: [table.noteId, table.taskId] })],
);
/** Captures directed note-to-note context links. */
export const noteLinks = sqliteTable(
  'note_links',
  {
    noteId: text('note_id')
      .notNull()
      .references(() => notes.id, { onDelete: 'cascade' }),
    linkedNoteId: text('linked_note_id')
      .notNull()
      .references(() => notes.id, { onDelete: 'cascade' }),
  },
  (table) => [primaryKey({ columns: [table.noteId, table.linkedNoteId] })],
);
/** Captures directed task dependencies and related work. */
export const taskLinks = sqliteTable(
  'task_links',
  {
    taskId: text('task_id')
      .notNull()
      .references(() => tasks.id, { onDelete: 'cascade' }),
    linkedTaskId: text('linked_task_id')
      .notNull()
      .references(() => tasks.id, { onDelete: 'cascade' }),
  },
  (table) => [primaryKey({ columns: [table.taskId, table.linkedTaskId] })],
);
/** Associates tasks with supporting notes. */
export const taskNotes = sqliteTable(
  'task_notes',
  {
    taskId: text('task_id')
      .notNull()
      .references(() => tasks.id, { onDelete: 'cascade' }),
    noteId: text('note_id')
      .notNull()
      .references(() => notes.id, { onDelete: 'cascade' }),
  },
  (table) => [primaryKey({ columns: [table.taskId, table.noteId] })],
);
/** Stores signed cash-flow records. */
export const expenses = sqliteTable(
  'expenses',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    amount: integer('amount').notNull(),
    description: text('description'),
    createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
    updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull(),
  },
  (table) => [
    index('expenses_created_at_index').on(table.createdAt),
    index('expenses_user_created_at_id_index').on(table.userId, table.createdAt, table.id),
  ],
);
/** Associates expenses with any number of reusable user tags. */
export const expenseTags = sqliteTable(
  'expense_tags',
  {
    expenseId: text('expense_id').notNull().references(() => expenses.id, { onDelete: 'cascade' }),
    tagId: text('tag_id').notNull().references(() => tags.id, { onDelete: 'cascade' }),
  },
  (table) => [primaryKey({ columns: [table.expenseId, table.tagId] })],
);
/** Stores the repeat rule from which the events of one series are created. */
export const eventTemplates = sqliteTable(
  'event_templates',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    description: text('description'),
    startsAt: integer('starts_at', { mode: 'timestamp_ms' }).notNull(),
    endsAt: integer('ends_at', { mode: 'timestamp_ms' }).notNull(),
    frequency: text('frequency', { enum: ['daily', 'weekly', 'monthly', 'yearly'] }).notNull(),
    repeatUntil: integer('repeat_until', { mode: 'timestamp_ms' }),
    generatedUntil: integer('generated_until', { mode: 'timestamp_ms' }).notNull(),
    revision: integer('revision').notNull(),
    createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
    updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull(),
  },
  (table) => [index('event_templates_user_id_index').on(table.userId)],
);
/** Stores one-time events and the already created days of a series. */
export const events = sqliteTable(
  'events',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    description: text('description'),
    startsAt: integer('starts_at', { mode: 'timestamp_ms' }).notNull(),
    endsAt: integer('ends_at', { mode: 'timestamp_ms' }).notNull(),
    templateId: text('template_id').references(() => eventTemplates.id, { onDelete: 'cascade' }),
    templateSlotAt: integer('template_slot_at', { mode: 'timestamp_ms' }),
    createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
    updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull(),
  },
  (table) => [
    index('events_user_starts_at_index').on(table.userId, table.startsAt),
    uniqueIndex('events_template_slot_unique').on(table.templateId, table.templateSlotAt),
  ],
);
/** Associates repeat rules with the tags copied to every created event. */
export const eventTemplateTags = sqliteTable(
  'event_template_tags',
  {
    templateId: text('template_id')
      .notNull()
      .references(() => eventTemplates.id, { onDelete: 'cascade' }),
    tagId: text('tag_id')
      .notNull()
      .references(() => tags.id, { onDelete: 'cascade' }),
  },
  (table) => [primaryKey({ columns: [table.templateId, table.tagId] })],
);
/** Associates events with any number of reusable user tags. */
export const eventTags = sqliteTable(
  'event_tags',
  {
    eventId: text('event_id')
      .notNull()
      .references(() => events.id, { onDelete: 'cascade' }),
    tagId: text('tag_id')
      .notNull()
      .references(() => tags.id, { onDelete: 'cascade' }),
  },
  (table) => [primaryKey({ columns: [table.eventId, table.tagId] })],
);
/** Stores each user's settings as one JSON document. */
export const userPreferences = sqliteTable('user_preferences', {
  userId: text('user_id')
    .primaryKey()
    .references(() => users.id, { onDelete: 'cascade' }),
  settings: text('settings').notNull(),
  updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull(),
});
/** Exposes the complete Drizzle schema to the D1 adapter. */
export const schema = {
  users,
  userRefreshTokens,
  tags,
  views,
  viewTags,
  notes,
  tasks,
  taskTags,
  noteTags,
  noteTasks,
  noteLinks,
  taskLinks,
  taskNotes,
  expenses,
  expenseTags,
  eventTemplates,
  events,
  eventTemplateTags,
  eventTags,
  userPreferences,
};
