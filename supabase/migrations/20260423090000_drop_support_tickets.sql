-- Drop support-ticket tables and related objects (forward-only migration).
-- The help widget and support ticket system have been removed from the app.

-- Triggers first (depend on functions, which depend on tables)
DROP TRIGGER IF EXISTS on_new_support_ticket ON support_tickets;
DROP TRIGGER IF EXISTS support_tickets_updated_at ON support_tickets;

-- Functions
DROP FUNCTION IF EXISTS notify_new_ticket() CASCADE;
DROP FUNCTION IF EXISTS update_support_tickets_updated_at() CASCADE;

-- Tables (cascade removes RLS policies and indexes)
DROP TABLE IF EXISTS support_ticket_comments;
DROP TABLE IF EXISTS support_tickets;
