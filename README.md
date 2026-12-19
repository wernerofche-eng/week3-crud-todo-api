# Week 3 Todo API

A Node.js and Express REST API for managing a list of todos in memory. This project extends the [Week 3 starter repository](https://github.com/skenpo2/week3-crud-todo-api).

## Run locally

Install Node.js 18 or later, then run

```sh
npm ci
npm start
```

The server listens on `http://localhost:3002`. Set the `PORT` environment variable to use a different port. Use `npm run dev` for automatic restarts during development.

## Routes

| Method | Path | Result |
| --- | --- | --- |
| GET | `/todos` | List all todos |
| GET | `/todos/:id` | Read one todo, or return 404 if it does not exist |
| GET | `/todos/active` | List todos whose `completed` value is false |
| GET | `/todos/completed` | List completed todos |
| POST | `/todos` | Create a todo, returning 201 |
| PATCH | `/todos/:id` | Update the supplied fields |
| PUT | `/todos/:id` | Replace both editable fields |
| DELETE | `/todos/:id` | Delete a todo, returning 204 |

A todo has an integer `id`, a non-empty string `task`, and a boolean `completed`. POST requires `task` and defaults `completed` to false. IDs are assigned by the server. PUT requires both editable fields. PATCH accepts either or both. Invalid input returns 400 and a missing todo returns 404.

## Try the API

```sh
curl http://localhost:3002/todos
curl http://localhost:3002/todos/1
curl http://localhost:3002/todos/active
curl -X POST http://localhost:3002/todos -H 'Content-Type: application/json' -d '{"task":"Review the API"}'
curl -X PATCH http://localhost:3002/todos/1 -H 'Content-Type: application/json' -d '{"completed":true}'
curl -X PUT http://localhost:3002/todos/1 -H 'Content-Type: application/json' -d '{"task":"Practice Express","completed":false}'
curl -X DELETE http://localhost:3002/todos/1
```

The same requests can be sent from Postman or Thunder Client. Choose JSON for request bodies.

## Tests

```sh
npm test
```

The automated tests exercise single reads, validation, active and completed filtering, updates, deletion, ID allocation, and malformed JSON. Each test starts an isolated app instance.

## Storage

Data is stored in an array in memory. Restarting the server restores the two sample todos and clears changes.
