# MyContacts Backend API

A complex Node.js backend API for managing contacts with authentication using Express, MongoDB, JWT, and Mongoose.

## Features

User Authentication: Register and login users with hashed passwords and JWT authentication.
Contact Management: Create, update, delete, and retrieve contacts for authenticated users.
Validation: Input validation to ensure all fields are mandatory when creating a contact or registering a user.
Error Handling: Centralized error handling for easier debugging.
JWT Authentication: Routes are protected with JSON Web Tokens for secure access to the API.

## API Endpoints

- **POST** `/api/users/register`: Register user
- **POST** `/api/users/login`: Login user
- **GET** `/api/contacts`: Get all contacts (Protected)
- **POST** `/api/contacts`: Create a contact (Protected)


## Search, pagination and tests

`GET /api/contacts` supports `?q=` (case-insensitive search over name, email, phone), `?sort=name|-name|email|-email|createdAt|-createdAt`, `?page=` and `?limit=` (max 100). Totals are returned in `X-Total-Count`, `X-Page` and `X-Total-Pages` headers.

Security fixes: contacts are now readable only by their owner (403 otherwise), updates are limited to name/email/phone, a missing token returns 401 instead of hanging, errors return a single response and hide stack traces in production.

Run the tests with `npm test` (Jest + Supertest, model mocked, no database needed).
