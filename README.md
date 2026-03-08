# Time Tracking App

Modern full-stack monorepo with **Turborepo**, **pnpm**, **React**, **NestJS**, and **Prisma**.

## Structure

```
apps/
├── web/                    # React + Vite + shadcn/ui
└── api/                    # NestJS + Prisma
packages/
└── database/               # Prisma schema + client
tooling/
├── eslint-config/          # Shared ESLint configs
├── prettier-config/        # Shared Prettier config
└── typescript-config/      # Shared TypeScript configs
```

## Quick Start

```bash
# Install dependencies
pnpm install

# Start PostgreSQL
docker compose up -d

# Setup database
pnpm db:generate
pnpm db:push
pnpm db:seed
pnpm db:studio

# Start dev servers
pnpm dev
```

- Frontend: http://localhost:5173
- Backend: http://localhost:3001

## Commands

```bash
pnpm dev          # Start all apps
pnpm build        # Build all apps
pnpm lint         # Lint code
pnpm type-check   # Type check
pnpm format       # Format code

pnpm db:generate  # Generate Prisma client
pnpm db:push      # Push schema to DB
pnpm db:migrate   # Run migrations
pnpm db:studio    # Open Prisma Studio
```

## Tech Stack

- **Frontend**: React 19, Vite, shadcn/ui, Tailwind CSS
- **Backend**: NestJS, Express
- **Database**: PostgreSQL, Prisma
- **Monorepo**: Turborepo, pnpm workspaces
- **Quality**: Husky, commitlint, lint-staged, ESLint, Prettier

## Git Hooks

Pre-commit hooks automatically:

- Format code with Prettier
- Fix linting issues with ESLint
- Validate commit messages (conventional commits)

### Commit Format

```
feat: add user authentication
fix: resolve database connection issue
docs: update README
```

Valid types: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`

**Frontend:**

```bash
cd apps/web
pnpm preview
```

**Backend:**

```bash
cd apps/api
pnpm start:prod
```

### Business Rules of timeframes

- Multiple entries per day are allowed (across different projects or multiple sessions on the same project)
- Total hours per user per day cannot exceed 24h — validated on every create and update
- Entries can be logged for past dates
- Each entry requires a description of completed work
- User must be assigned to the project (`UserProject.status = ACTIVE`) to log hours

### 24h Validation

On every create/update the service aggregates existing hours for the user on that date (excluding the current entry on update) and rejects if the new total would exceed 24:

```
existingHours = SUM(hours) WHERE userId = X AND date = D AND id != currentEntryId
if (existingHours + newHours > 24) → 400 Bad Request
```

### API Endpoints

| Method   | Endpoint                                             | Description                                      |
| -------- | ---------------------------------------------------- | ------------------------------------------------ |
| `POST`   | `/timeframes`                                        | Create new entry                                 |
| `GET`    | `/timeframes`                                        | Get my entries (`?from=`, `?to=`, `?projectId=`) |
| `GET`    | `/timeframes/:id`                                    | Get single entry                                 |
| `GET`    | `/timeframes/daily-summary?date=`                    | Total hours + remaining for a day                |
| `PATCH`  | `/timeframes/:id`                                    | Update hours or description                      |
| `DELETE` | `/timeframes/:id`                                    | Delete entry                                     |
| `GET`    | `/timeframes/manager/:userId`                        | Manager: view entries for a user                 |
| `GET`    | `/timeframes/manager/:userId/missing-days?from=&to=` | Manager: find days with no logged hours          |

### Example Entry

```json
{
  "projectId": "uuid",
  "date": "2026-02-02",
  "hours": 4,
  "description": "Fixed login button layout on mobile, added unit tests"
}
```

## 📚 Learn More

- [Turborepo Documentation](https://turbo.build/repo/docs)
- [pnpm Documentation](https://pnpm.io/)
- [Vite Documentation](https://vitejs.dev/)
- [NestJS Documentation](https://nestjs.com/)
- [Prisma Documentation](https://www.prisma.io/)
- [Docker Documentation](https://docs.docker.com/)
