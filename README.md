# Expense Manager App - Microservices Architecture

A full-stack Expense Manager application built with a microservices architecture. It demonstrates a production-ready setup utilizing React for the frontend, Node.js + Express for backend services, NGINX as an API gateway/reverse proxy, Docker for containerization, and GitHub Actions for CI/CD.

## Architecture

The system is composed of several independent components passing through a single NGINX Reverse Proxy gateway:

![Architecture Diagram](https://via.placeholder.com/800x400.png?text=NGINX+Gateway+-%3E+Microservices)

1. **Frontend (React)**: Served by NGINX. Running as an SPA making requests to `/api/*`.
2. **Auth Service**: Node.js/Express. Handles User registration, login, and JWT generation. Connects to MongoDB.
3. **Expense Service**: Node.js/Express. Core business logic to add, view, and delete expenses. Validates JWT and communicates with the Notification Service asynchronously. Connects to MongoDB.
4. **Notification Service**: Node.js/Express. Stores and retrieves user notifications. Connects to MongoDB.
5. **MongoDB**: Primary database used by all services (in production, they might each have separated databases or collections for strict isolation).
6. **NGINX**: API Gateway. Routes:
   - `/` -> Served from static React build files
   - `/api/auth/*` -> `auth-service:5001`
   - `/api/expenses/*` -> `expense-service:5002`
   - `/api/notifications/*` -> `notification-service:5003`

## Quick Start Local Setup

### Requirements
- Docker and docker-compose installed

### Run Locally
```bash
# Clone the repository
git clone https://github.com/yourusername/expense-manager.git
cd expense-manager

# Start all microservices in disconnected mode
docker-compose up --build -d
```

The application will be accessible at: `http://localhost:80` (or `http://localhost`). NGINX will serve the frontend. 

## API Routes

### Auth Service (Port 5001)
- `POST /api/auth/register` - Register a new user (`name`, `email`, `password`)
- `POST /api/auth/login` - Authenticate a user and receive JWT

### Expense Service (Port 5002)
*(Requires Bearer JWT in Authorization header)*
- `GET /api/expenses` - Get user's expenses
- `POST /api/expenses` - Create an expense (`title`, `amount`, `category`)
- `DELETE /api/expenses/:id` - Delete an expense

### Notification Service (Port 5003)
- `POST /api/notifications` - (Internal) Add a notification for a user
- `GET /api/notifications/:userId` - Get user notifications

## Deployment Info
This project includes a CI/CD GitHub Actions pipeline `.github/workflows/deploy.yml` which deploys the stack dynamically to an AWS EC2 instance upon merging to `main`. 
Ensure you define standard secrets (`EC2_HOST`, `EC2_USER`, `EC2_SSH_KEY`) in your repository settings.

## License
MIT License
