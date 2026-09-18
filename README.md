# Todo List

A learning project built with HTML, CSS, JavaScript, JustValidate, and
PocketBase. Users can create an account, sign in, and manage a private list of
tasks.

## Features

- User registration and sign-in
- Client-side form validation with JustValidate
- Username validation: 3–20 letters, numbers, or underscores
- Password validation: at least 8 characters, including a letter and a number
- Password confirmation validation
- Private tasks associated with the signed-in user
- Create, complete, search, and delete tasks
- Delete all tasks
- Session restoration and logout
- Task persistence through PocketBase

## Technologies

- HTML5
- CSS3
- Vanilla JavaScript
- [JustValidate](https://just-validate.dev/)
- [PocketBase](https://pocketbase.io/)
- Docker (optional, for backend deployment)

## Project structure

```text
.
├── assets/                 # Icons
├── backend/
│   ├── pb_migrations/        # PocketBase collection migrations
│   ├── Dockerfile
│   └── .dockerignore
├── styles/                 # Global and component styles
├── index.html              # Sign-in page
├── register.html           # Registration page
├── todo.html               # Protected Todo page
├── login.js
├── register.js
└── script.js
```

## Run locally

### 1. Download the project

Clone the repository and open it in VS Code:

```bash
git clone https://github.com/integralimen/todo-list.git
cd todo-list
```

### 2. Download PocketBase

Download the appropriate PocketBase archive for your operating system from
the [official downloads page](https://pocketbase.io/docs/). Extract it and put
the `pocketbase` executable inside the `backend` directory.

The executable and local database are intentionally excluded from Git.

### 3. Start PocketBase

In a terminal, run:

```bash
cd backend
chmod +x pocketbase
./pocketbase serve
```

PocketBase will normally be available at:

```text
http://127.0.0.1:8090
```

On the first launch, follow the address shown in the terminal to create a
PocketBase superuser. The included migrations automatically create the
`TODO_users` and `TODO_tasks` collections.

Keep this terminal running while using the application.

### 4. Start the frontend

Open the project with a local development server. For example, use the
**Live Server** extension in VS Code:

1. Open `index.html`.
2. Click **Go Live** in the VS Code status bar.
3. Open the local address provided by Live Server.

Create an account, sign in, and start adding tasks.

## GitHub Pages

The frontend can be viewed with GitHub Pages, but the current application is
configured to connect to PocketBase at `http://127.0.0.1:8090`. Registration,
sign-in, and task storage therefore require PocketBase to be running locally.

This repository does not include production hosting for the database. It is
intended as a learning project.

## Local data and security

PocketBase stores local application data in `backend/pb_data/`. This directory
may contain accounts and password hashes, so it must not be committed to Git.
It is already included in `.gitignore`.
