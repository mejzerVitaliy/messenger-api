# Messenger API

## Tech Stack

- NestJS
- TypeScript
- Prisma
- PostgreSQL
- Socket.IO
- Docker & Docker Compose

## Prerequisites

- [Node.js](https://nodejs.org/) v18+
- [Docker](https://www.docker.com/) & Docker Compose
- npm

## Local Setup

### 1. Clone the repository

```bash
git clone <repository-url>
cd messenger-api
```

### 2. Install dependencies

```bash
npm install
```

### 3. Create the environment file

```bash
cp .env.example .env
```

Fill in the `.env` file with your values:

### 4. Build the Docker image

```bash
docker compose build
```

### 5. Change the database host to `localhost`

In your `.env` file, temporarily replace `postgres` with `localhost` in the `DATABASE_URL`:

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/messenger"
```

### 6. Start only the database container

```bash
docker compose up postgres -d
```

### 7. Generate Prisma client

```bash
npx prisma generate
```

### 8. Apply database migrations

```bash
npx prisma migrate deploy
```

### 9. Restore the database host back to `postgres`

In your `.env` file, change `localhost` back to `postgres`:

```env
DATABASE_URL="postgresql://postgres:postgres@postgres:5432/messenger"
```

### 10. Start the full application

```bash
docker compose up
```

The API will be available at `http://localhost:3001`.
Swagger docs: `http://localhost:3001/api/docs`.

## API Endpoints

### REST

| Method | Endpoint             | Description              |
| ------ | -------------------- | ------------------------ |
| GET    | `/api/chat`          | Get all user chats       |
| GET    | `/api/chat/:id`      | Get chat by ID           |
| POST   | `/api/chat`          | Create a new chat        |
| POST   | `/api/chat/:id/upload` | Send message with files |

### WebSocket Events

| Direction        | Event             | Description              |
| ---------------- | ----------------- | ------------------------ |
| Client → Server  | `send_message`    | Send a text message      |
| Client → Server  | `edit_message`    | Edit a message           |
| Client → Server  | `delete_message`  | Delete a message         |
| Client → Server  | `join_chat`       | Join a chat room         |
| Client → Server  | `get_messages`    | Get message history      |
| Server → Client  | `new_message`     | New message received     |
| Server → Client  | `message_edited`  | Message was edited       |
| Server → Client  | `message_deleted` | Message was deleted      |
| Server → Client  | `messages`        | Message history response |

## Useful Commands

```bash
npx prisma studio          # Open Prisma Studio (DB GUI)
npx prisma migrate dev     # Create a new migration
npm run lint               # Run ESLint
docker compose down        # Stop all containers
docker compose logs -f api # Follow API logs
```