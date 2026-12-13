NEXFLOW     /     DEVELOPER FEEDBACK

# My experience with Code0

I used the [Code0 VS Code extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0) as my coding assistant while building NexFlow, a visual workflow automation platform. What I valued most was being able to discuss a feature in plain language and then work through the details in code.

## Seeing the whole workflow

In NexFlow, a user can connect a manual trigger to a Telegram action, click Run, and watch the execution progress. That simple interaction spans the React editor, the Node.js server, and the Telegram API. Code0 gave me a useful way to think through how those pieces fit together from the user's perspective.

## Asking better questions during development

I especially appreciated being able to explore small, specific questions. For example, what should the editor show while a message is being sent? What should the user see if delivery fails? Thinking through these questions helped me connect technical decisions to the experience of running a workflow.

## Five development activities

### 1. Authentication and validation

**Code0 review question** — How does the API handle duplicate accounts and incorrect passwords?

**How I checked it** — I separated account creation from sign-in so I could check three distinct cases. I registered a test account, repeated the registration with the same email, and then tried signing in with an incorrect password.

**Outcome** — Registration returned HTTP 201. Reusing the email returned 409, and an incorrect password returned 401.

### 2. MongoDB integration

**Code0 review question** — How can I confirm that edits persist and deletion removes related records?

**How I checked it** — A changed title in the editor could reflect local React state alone. I fetched the workflow again after editing it, then checked the database for both the workflow and its execution records after deletion.

**Outcome** — A separate GET request returned the edited workflow title. After deletion, MongoDB contained no remaining workflows or executions in the test database.

### 3. API testing

**Code0 review question** — Which invalid inputs should the workflow endpoints reject?

**How I checked it** — I focused on what happens when a client skips the usual form checks. I sent two incomplete requests directly to the API, one without workflow details and one without the ID needed to start a run.

**Outcome** — Creating a workflow with an empty request body and starting a run without a workflow ID both returned HTTP 400.

### 4. Workflow execution

**Code0 review question** — How can I tell when a background run finishes?

**How I checked it** — I treated request acceptance and execution completion as separate checks. I started a workflow containing only a trigger and then looked up its execution record to see whether the background work had finished.

**Outcome** — The API returned HTTP 200 when it accepted a trigger-only run. A later MongoDB query confirmed the final status was `SUCCESS`.

### 5. React frontend

**Code0 review question** — How should dashboard access change after logout?

**How I checked it** — I followed the same user through sign-up, logout, and sign-in. I opened the dashboard URL directly after logout to check whether access was still restricted when I bypassed the navigation menu.

**Outcome** — In Chrome, signup opened the dashboard. After logout, visiting the dashboard redirected to sign-in. Signing back in restored access to the workflow editor.

### Test scope

I used a temporary MongoDB replica set and dummy credentials. I did not test live Telegram delivery or external webhook requests.

## Why I would use Code0 again

The most helpful part was the freedom to move between a design question and a code detail without losing sight of the feature. I could compare ideas, ask follow-up questions, and decide what suited NexFlow. I would gladly use Code0 again on a full-stack project.

Thank you to the Code0 team for supporting my work on NexFlow.
