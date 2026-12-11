# RideBridge

RideBridge is a community ride-sharing platform. Drivers post the trips they are
already making, riders search their route and request a seat, and both sides
agree on the details in a private chat. It is not a taxi service: there is no
platform fee and no surge pricing.

## What it does

**Riders**

- Search rides by origin, destination and date, or browse everything leaving soon
- Filter by vehicle type, price and verified drivers; sort by time, price, seats or rating
- Request a seat and follow the request (pending, confirmed, declined) from the dashboard
- Chat with the driver once a booking is confirmed
- Cancel a booking and rate the driver after the trip

**Drivers**

- Post one-off or daily rides with price, seats and vehicle type
- Confirm or decline seat requests; seats are never overbooked
- Edit or delete rides (riders with open requests are notified)
- See passengers, shared cost and rating at a glance

**Platform**

- Password login and mobile OTP login (Firebase phone auth)
- Aadhaar checksum and driving-licence format checks with verified badges
- Real-time chat over Socket.IO, one conversation per ride and rider
- Notifications stored for booking events
- Admin panel with platform statistics, charts, and user and ride management
- Contact form and FAQ, with an emergency line on the Help page

## Tech stack

| Layer    | Tools                                                                     |
| -------- | ------------------------------------------------------------------------- |
| Frontend | React 18, Vite 4, Tailwind CSS, Radix UI, Framer Motion, Recharts         |
| Backend  | Node.js, Express 5, Mongoose 8, Socket.IO, JSON Web Tokens                |
| Services | MongoDB, Firebase (phone auth, Realtime Database, Hosting), Photon (OSM) for place suggestions |

## Project structure

```
RideBridge/
├── Backend/
│   ├── config/        # database connection
│   ├── controllers/   # route handlers
│   ├── middleware/    # auth and admin guards
│   ├── models/        # Mongoose schemas
│   ├── routes/        # Express routers
│   ├── utils/         # shared validators
│   ├── socket.js      # real-time chat
│   └── server.js
├── Frontend/
│   ├── src/
│   │   ├── components/   # UI, dashboard, chat, auth, admin
│   │   ├── contexts/     # auth, socket and chat state
│   │   ├── lib/          # API client and helpers
│   │   └── pages/
│   └── dist/             # production build served by Firebase Hosting
└── firebase.json
```

## Getting started

You need Node.js 18 or newer and a MongoDB database.

### Backend

```bash
cd Backend
npm install
cp .env.example .env   # then fill in the values
npm start
```

| Variable                        | Purpose                                                    |
| ------------------------------- | ---------------------------------------------------------- |
| `MONGO_URI`                     | MongoDB connection string                                  |
| `JWT_SECRET`                    | Secret used to sign login tokens                           |
| `PORT`                          | Port to listen on (default `5000`)                         |
| `CLIENT_URL`                    | Allowed frontend origin(s) for CORS, comma separated       |
| `FIREBASE_SERVICE_ACCOUNT`      | Service-account JSON on one line (OTP login only)          |
| `FIREBASE_SERVICE_ACCOUNT_PATH` | Or a path to the key file (default `./serviceAccountKey.json`) |

### Frontend

```bash
cd Frontend
npm install
cp .env.example .env   # optional, defaults point at localhost:5000
npm run dev
```

| Variable          | Purpose                                             |
| ----------------- | --------------------------------------------------- |
| `VITE_API_URL`    | Base URL of the API (default `http://localhost:5000/api`) |
| `VITE_SOCKET_URL` | Socket.IO server URL (default `http://localhost:5000`)    |

The app runs at `http://localhost:5173`. Build for production with
`npm run build`; `firebase deploy` publishes `Frontend/dist`.

## API overview

All routes are prefixed with `/api`. Routes marked 🔒 need a `Bearer` token.

| Area          | Routes                                                                                           |
| ------------- | ------------------------------------------------------------------------------------------------ |
| Auth          | `POST /auth/register`, `POST /auth/login`, `POST /auth/otp-login`, `GET /auth/me` 🔒             |
| Profile       | `GET /users/profile` 🔒, `PUT /users/profile` 🔒                                                  |
| Rides         | `GET /rides/search`, `GET /rides/:id`, `POST /rides` 🔒, `PUT /rides/:id` 🔒, `DELETE /rides/:id` 🔒, `GET /rides/my-offered` 🔒, `GET /rides/my-booked` 🔒 |
| Bookings      | `POST /bookings` 🔒, `GET /bookings/driver` 🔒, `GET /bookings/rider` 🔒, `GET /bookings/status/:rideId` 🔒, `PUT /bookings/:id/confirm` 🔒, `PUT /bookings/:id/cancel` 🔒 |
| Chat          | `GET /chat/conversations` 🔒, `GET /chat/ride/:rideId?with=<userId>` 🔒                           |
| Reviews       | `POST /reviews` 🔒, `GET /reviews/given` 🔒, `GET /reviews/:userId`                               |
| Notifications | `GET /notifications` 🔒, `GET /notifications/unread-count` 🔒, `PUT /notifications/read-all` 🔒, `PUT /notifications/:id/read` 🔒 |
| Admin         | `GET /admin/stats`, `/admin/daily-rides`, `/admin/user-growth`, `/admin/vehicle-distribution`, `/admin/popular-routes`, `/admin/users`, `/admin/rides` and `DELETE /admin/users/:id`, `/admin/rides/:id` 🔒 (admin only) |

Socket.IO events: the client emits `sendMessage` (`rideId`, `receiverId`,
`body`); the server emits `receiveMessage` to both people and `chatError` when a
message is rejected.

## Notes

- Admin accounts cannot be created through sign-up. Set `userType: "admin"` on a
  user directly in the database.
- Place suggestions come from the public Photon API. If it is unreachable the
  fields still accept typed text.
- Ride prices are agreed and settled between riders and drivers; RideBridge does
  not process payments.

## Author

**Siddharth** — [@Siddh-03](https://github.com/Siddh-03)
