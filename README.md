# Twilio Video Call App

A real-time video calling application built with **React**, **Tailwind CSS**, **Express**, and the **Twilio Video SDK**.

Users can create or join video rooms and communicate with each other through high-quality video and audio.

---

## Project Structure

```
twilio/
├── back/                        # Express backend (token server)
│   └── src/
│       ├── index.ts             # Express server + /token route
│       └── twilio.ts            # Reusable Twilio token generation helpers
├── front/                       # React frontend (Vite + Tailwind)
│   └── src/
│       ├── App.tsx              # Landing page – Create / Join room modals
│       ├── main.tsx             # React entry point
│       ├── index.css            # Tailwind imports & custom animations
│       └── components/
│           ├── VideoRoom.tsx    # Core room logic – connects to Twilio, manages participants
│           ├── Participant.tsx  # Renders a single participant's video & audio
│           └── Controls.tsx     # Mute, camera toggle, and leave buttons
└── video-quickstart-js/         # Twilio's official JS reference app (read-only reference)
```

---

## How It Works

### 1. Landing Page — `App.tsx`

The entry screen shows two buttons: **Create Room** and **Join Room**.

Each opens a modal asking for:

- **Your Name** — used as your identity in the video room.
- **Room Name** — the Twilio room to create or join. Two users entering the same room name will be connected together.

When the form is submitted, the app switches from the landing page to the `<VideoRoom>` component.

### 2. Token Server — `back/src/index.ts`

Before a browser can connect to a Twilio room it needs a short-lived **Access Token** signed with your Twilio credentials.

| Detail        | Value                                    |
| ------------- | ---------------------------------------- |
| **Endpoint**  | `GET /token?username=<name>&room=<room>` |
| **Port**      | `3000` (configurable via `PORT` env var) |
| **Token TTL** | 4 hours (`14400` seconds)                |

The server:

1. Reads `TWILIO_ACCOUNT_SID`, `TWILIO_API_KEY`, and `TWILIO_API_SECRET` from a `.env` file.
2. Creates a Twilio `AccessToken` with the caller's identity.
3. Attaches a `VideoGrant` scoped to the requested room.
4. Returns the JWT string in the response body.

CORS is enabled so the frontend (running on a different port) can call this endpoint.

### Reusable Twilio module — `back/src/twilio.ts`

Twilio-specific logic is extracted into a reusable module:

- `createTwilioConfigFromEnv()` — validates and loads `TWILIO_ACCOUNT_SID`, `TWILIO_API_KEY`, `TWILIO_API_SECRET`
- `generateVideoToken()` — creates a room-scoped Twilio Video JWT for a given identity

This keeps `index.ts` thin and makes token logic reusable in other routes/services.

### 3. Video Room — `VideoRoom.tsx`

This is the main component that orchestrates the entire video call. It:

1. **Fetches a token** from the backend using the username and room name.
2. **Connects to Twilio** via `twilio-video`'s `connect()` function with optimized settings:
   - **Bandwidth profile** — collaboration mode, dominant speaker gets high priority.
   - **VP8 simulcast** — the media server adapts video quality per participant based on their bandwidth.
   - **720p @ 24 fps** capture resolution.
   - **16 kbps max audio bitrate** (optimized for voice, not music).
   - On **mobile browsers**, incoming video bitrate is capped at 2.5 Mbps.
3. **Tracks participants** — maintains a list of remote participants, subscribing to `participantConnected` and `participantDisconnected` events.
4. **Dominant speaker detection** — listens to Twilio's `dominantSpeakerChanged` event and highlights whichever participant is speaking the most.
5. **Pinning** — click any participant's tile to pin them as the large/active view. Click again to unpin and return to automatic dominant-speaker mode.
6. **Mute / Camera toggle** — enables or disables local audio/video tracks without disconnecting.
7. **Leave room** — disconnects from Twilio, stops local tracks, and returns to the landing page.
8. **Mobile visibility handling** — when the app is backgrounded on mobile, the local video track is stopped and unpublished. When foregrounded, a new video track is created and published.

**Layout:**

- A **large active view** showing the dominant speaker (or pinned participant).
- A **sidebar** with thumbnail tiles for all other participants (scrollable on mobile).
- A **bottom control bar** with mute, camera, and leave buttons.

### 4. Participant — `Participant.tsx`

Renders a single participant (local or remote). Responsibilities:

- **Attaches video/audio tracks** to `<video>` and `<audio>` DOM elements using `track.attach()`.
- **Subscribes to track events** — `trackSubscribed`, `trackUnsubscribed`, `trackPublished`, `trackUnpublished` — so media updates in real-time as participants toggle their camera/mic.
- **Detaches tracks on cleanup** — prevents memory leaks by calling `track.detach()` and clearing `srcObject`.
- Shows a **placeholder avatar** (first letter of the identity) when the participant's camera is off.
- Displays the participant's **name**, a **(You)** label for the local participant, a **muted icon** when audio is unavailable, and a **pin icon** when pinned.

### 5. Controls — `Controls.tsx`

A stateless UI component that renders three buttons:

| Button         | Action                           | Visual                                            |
| -------------- | -------------------------------- | ------------------------------------------------- |
| **Microphone** | Toggles local audio track on/off | White icon when active, red background when muted |
| **Camera**     | Toggles local video track on/off | White icon when active, red background when off   |
| **Leave**      | Disconnects from the room        | Red phone-down icon                               |

---

## Environment Variables

Create a `.env` file inside the `back/` folder:

```env
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_API_KEY=SKxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_API_SECRET=your_api_secret_here
PORT=3000
```

You can get these values from the [Twilio Console](https://www.twilio.com/console):

- **Account SID** — found on the dashboard.
- **API Key & Secret** — create them at [Console → API Keys](https://www.twilio.com/console/project/api-keys).

---

## Getting Started

## Twilio Quick Start (Recommended)

### 1) Create Twilio credentials

In Twilio Console:

- Copy **Account SID**
- Create an **API Key + Secret** (not Auth Token)

### 2) Configure backend env

Create `back/.env`:

```env
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_API_KEY=SKxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_API_SECRET=your_api_secret_here
PORT=3000
```

### 3) Install dependencies

```bash
cd back && npm install
cd ../front && npm install
```

### 4) Start backend and frontend

Terminal 1:

```bash
cd back
npm run dev
```

Terminal 2:

```bash
cd front
npm run dev
```

### 5) Open app and place a call

- Open `https://localhost:5174`
- Click **Create Room** on one browser/device
- Click **Join Room** with same room name on another browser/device

If your browser shows a certificate warning in dev, accept it once and continue.

### 6) Optional production-style backend run

```bash
cd back
npm run build
npm start
```

### 7) Verify token endpoint quickly

```bash
curl "http://localhost:3000/token?username=alice&room=test-room"
```

You should get a long JWT string as response.

### Prerequisites

- **Node.js** 18+
- A **Twilio account** with Video enabled
- API Key and Secret from the Twilio Console

### Install dependencies

```bash
# Backend
cd back
npm install

# Frontend
cd ../front
npm install
```

### Run the app

Open two terminals:

```bash
# Terminal 1 — Start the backend
cd back
npm run dev
# → Express server running on 0.0.0.0:3000
```

```bash
# Terminal 2 — Start the frontend
cd front
npm run dev
# → Vite dev server at http://localhost:5174
```

Open **https://localhost:5174** in your browser. Create a room, then open a second browser tab (or another device on the same network) and join the same room name to start a video call.

---

## Tech Stack

| Layer         | Technology                                   |
| ------------- | -------------------------------------------- |
| **Frontend**  | React 19, Vite 7, TypeScript, Tailwind CSS 4 |
| **Backend**   | Express 5, TypeScript, Twilio Node SDK       |
| **Video**     | Twilio Video JS SDK (`twilio-video` v2)      |
| **Dev tools** | Nodemon, SWC, ESLint                         |

---

## Reference

The components were built based on Twilio's official [video-quickstart-js](https://github.com/twilio/video-quickstart-js) sample app, rewritten from jQuery to idiomatic React with hooks and TypeScript.
