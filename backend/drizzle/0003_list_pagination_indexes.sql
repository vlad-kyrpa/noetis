CREATE INDEX `expenses_user_created_at_id_index` ON `expenses` (`user_id`,`created_at`,`id`);--> statement-breakpoint
CREATE INDEX `tasks_user_updated_at_id_index` ON `tasks` (`user_id`,`updated_at`,`id`);--> statement-breakpoint
CREATE INDEX `notes_user_updated_at_id_index` ON `notes` (`user_id`,`updated_at`,`id`);
