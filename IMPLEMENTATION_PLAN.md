# NexFlow implementation plan

NexFlow will use email and password for sign-in, keep JWT sessions, and store application data in MongoDB through the official Node.js driver. The workflow editor will offer Manual Run, Webhook, and Telegram.

## 1. Simplify authentication

- Add a password field to signup and sign-in. On signup, store a password hash. On sign-in, verify the password and issue the session JWT directly in the existing `HttpOnly` cookie.
- Reuse the session middleware, `/api/auth/me`, and logout. Use consistent cookie settings for sign-in and logout across local and deployed environments, and remove session-token logging.
- Remove the Resend verification email, magic-link callback, and the Check Email and Auth Success pages. Send users into the app after successful authentication.
- If existing accounts need to carry over, preserve their IDs and require users to set a password through a verified enrollment process. Decide how to verify account ownership before retiring the current flow.

## 2. Replace Prisma and PostgreSQL with MongoDB

- Replace the Prisma client in `packages/db` with a shared MongoDB connection using the official `mongodb` driver. Set up collections and indexes for users, workflows, credentials, trigger catalog entries, executions, and node executions.
- Update the backend controllers and workflow engine to use MongoDB. Preserve public ID strings, API response shapes, ownership checks, workflow graph data, and execution history behavior. Recreate constraints such as unique user emails and explicitly handle dependent records where the application relies on database relations or cascade behavior.
- If there is data to retain, migrate it with ID references preserved and verify record counts and linked records before switching databases. If this is a fresh environment, initialize empty collections. Remove Prisma tooling, schema, migrations, and PostgreSQL configuration from the app after the cutover path is verified.

## 3. Remove the Resend workflow action

- Remove the Resend option from the editor, its configuration form, its engine handler, and the Resend credential type from the UI and API. Remove the Resend SDK and configuration once both the workflow action and magic-link code are gone.
- If saved workflows contain Resend nodes, identify them before rollout. Proposed handling is to show the node as unsupported and block execution until the owner removes it. This avoids reporting a successful run after skipping an email step. Review existing Resend credentials before deciding their migration or cleanup.
- Preserve Manual Run, the existing Webhook URL and behavior, and the Telegram action with its saved credentials. Keep current workflow API behavior and execution status updates for these nodes.

## 4. Verify before rollout

- Check signup, valid and invalid sign-in, logout, expired sessions, and access to protected workflows and credentials.
- Run an enabled workflow from Manual Run and from its existing Webhook URL. Verify Telegram delivery, execution status updates, and execution history for both entry points.
- Verify that existing supported workflows still open and run after migration, and that any legacy Resend workflow gets a clear message. Confirm that a fresh setup starts with MongoDB alone.

The first implementation decision is whether to migrate existing data or start with an empty MongoDB database. That determines whether the rollout needs a data migration, password enrollment, and handling for saved Resend nodes.
