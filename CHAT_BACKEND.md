# X-Coffee Chat Backend — Architecture & Integration Guide

## Overview

The chat backend is built with **NestJS** + **PostgreSQL** (TypeORM) + **Socket.IO** and supports:

- Direct messages (1-to-1 conversations)
- Group chats
- Channels (broadcast, public/private)
- Voice & video calls (WebRTC signaling)
- Real-time presence (online/offline)

---

## Modules

| Module | Path | Responsibility |
|---|---|---|
| `ChatModule` | `src/chat/` | 1-to-1 conversations & messages |
| `GroupsModule` | `src/groups/` | Group chats with role-based access |
| `ChannelsModule` | `src/channels/` | Broadcast channels (public/private) |
| `CallsModule` | `src/calls/` | Call lifecycle management |
| `RealtimeModule` | `src/realtime/` | Single Socket.IO gateway for everything real-time |

---

## Database Entities

### Chat

**Conversation**
```
id            uuid PK
participants  User[] ManyToMany
messages      Message[] OneToMany
lastMessageAt timestamp
createdAt     timestamp
```

**Message**
```
id             uuid PK
content        text
type           enum: text | image | voice | video
sender         User ManyToOne
conversation   Conversation ManyToOne
isRead         boolean
readAt         timestamp
isDeleted      boolean  (soft delete — content cleared, row kept)
createdAt      timestamp
```

### Groups

**Group**
```
id            uuid PK
name          string
description   string
avatarUrl     string
creatorId     uuid
lastMessageAt timestamp
createdAt     timestamp
```

**GroupMember**
```
id      uuid PK
group   Group ManyToOne
user    User ManyToOne
role    enum: admin | member
UNIQUE  (groupId, userId)
```

**GroupMessage**
```
id        uuid PK
content   text
type      enum: text | image | voice | video
sender    User ManyToOne
group     Group ManyToOne
isDeleted boolean
createdAt timestamp
```

### Channels

**Channel**
```
id              uuid PK
name            string UNIQUE
description     string
avatarUrl       string
owner           User ManyToOne
isPublic        boolean
subscriberCount integer (denormalized)
createdAt       timestamp
```

**ChannelMember**
```
id      uuid PK
channel Channel ManyToOne
user    User ManyToOne
role    enum: owner | admin | subscriber
UNIQUE  (channelId, userId)
```

**ChannelMessage**
```
id         uuid PK
content    text
type       enum: text | image | voice | video
author     User ManyToOne
channel    Channel ManyToOne
likesCount integer (denormalized)
isDeleted  boolean
createdAt  timestamp
```

### Calls

**Call**
```
id              uuid PK
caller          User ManyToOne
callee          User ManyToOne
callType        enum: voice | video
status          enum: initiated | ringing | active | ended | missed | rejected
conversationId  uuid optional
startedAt       timestamp  (set on accept)
endedAt         timestamp  (set on end)
durationSeconds integer    (calculated)
createdAt       timestamp
```

---

## REST API

All endpoints require `Authorization: Bearer <token>` header.

### Conversations

| Method | Path | Description |
|---|---|---|
| `POST` | `/chat/conversations` | Get or create 1-to-1 conversation (body: `{ participantId }`) |
| `GET` | `/chat/conversations` | List my conversations |
| `GET` | `/chat/conversations/:id` | Get conversation with messages |
| `GET` | `/chat/conversations/:id/messages` | Paginated messages (`?page=1&limit=30`) |
| `POST` | `/chat/conversations/:id/messages` | Send a message (body: `{ content, type? }`) |
| `POST` | `/chat/conversations/:id/read` | Mark all messages as read |
| `DELETE` | `/chat/messages/:id` | Soft-delete a message |

### Groups

| Method | Path | Description |
|---|---|---|
| `POST` | `/groups` | Create group (body: `{ name, description?, avatarUrl?, memberIds? }`) |
| `GET` | `/groups` | List my groups |
| `GET` | `/groups/:id` | Get group details |
| `PATCH` | `/groups/:id` | Update group (admin only) |
| `DELETE` | `/groups/:id` | Delete group (admin only) |
| `POST` | `/groups/:id/members` | Add member (body: `{ userId }`) |
| `DELETE` | `/groups/:id/members/:userId` | Remove member (admin or self) |
| `GET` | `/groups/:id/messages` | Paginated messages |
| `POST` | `/groups/:id/messages` | Send message |
| `DELETE` | `/groups/messages/:id` | Soft-delete a group message |

### Channels

| Method | Path | Description |
|---|---|---|
| `POST` | `/channels` | Create channel |
| `GET` | `/channels` | List public channels (`?search=keyword`) |
| `GET` | `/channels/my` | List my channels (owned + subscribed) |
| `GET` | `/channels/:id` | Get channel details |
| `PATCH` | `/channels/:id` | Update channel (owner/admin) |
| `DELETE` | `/channels/:id` | Delete channel (owner) |
| `POST` | `/channels/:id/subscribe` | Subscribe |
| `DELETE` | `/channels/:id/subscribe` | Unsubscribe |
| `GET` | `/channels/:id/messages` | Paginated messages |
| `POST` | `/channels/:id/messages` | Post message (owner/admin only) |
| `POST` | `/channels/messages/:id/like` | Like a message |

### Calls

| Method | Path | Description |
|---|---|---|
| `POST` | `/calls/initiate` | Initiate call (body: `{ calleeId, callType, conversationId? }`) |
| `PUT` | `/calls/:id/accept` | Accept call |
| `PUT` | `/calls/:id/reject` | Reject call |
| `PUT` | `/calls/:id/end` | End call |
| `GET` | `/calls/history` | Call history |

---

## WebSocket Gateway

**URL**: `ws://<host>/`  
**Authentication**: Pass JWT in handshake auth:

```js
const socket = io('ws://localhost:3000', {
  auth: { token: '<jwt>' },
  transports: ['websocket'],
});
```

Or via HTTP header: `Authorization: Bearer <token>`

---

### Presence

| Emit | Payload | Response / Broadcast |
|---|---|---|
| `get_online_users` | — | `{ onlineUserIds: string[] }` (ack) |
| — | — | **broadcast** `presence_update` `{ userId, online, lastSeen? }` on connect/disconnect |

---

### Direct Messages

| Emit | Payload | Ack / Broadcast |
|---|---|---|
| `join_conversation` | `{ conversationId }` | ack `{ success: true }` |
| `leave_conversation` | `{ conversationId }` | — |
| `send_message` | `{ conversationId, content, type? }` | ack `Message`; broadcast `new_message` to room `conv:<id>` |
| `mark_read` | `{ conversationId }` | broadcast `messages_read { conversationId, readBy }` |
| `typing_start` | `{ conversationId?, groupId? }` | broadcast `typing { userId, username, typing: true }` |
| `typing_stop` | `{ conversationId?, groupId? }` | broadcast `typing { userId, username, typing: false }` |

---

### Groups

| Emit | Payload | Ack / Broadcast |
|---|---|---|
| `join_group` | `{ groupId }` | ack `{ success: true }` |
| `send_group_message` | `{ groupId, content, type? }` | ack `GroupMessage`; broadcast `new_group_message { groupId, message }` |

---

### Channels

| Emit | Payload | Notes |
|---|---|---|
| `subscribe_channel` | `{ channelId }` | Joins Socket.IO room `channel:<id>` for live updates |

---

### Calls

| Emit | Payload | Ack / Broadcast |
|---|---|---|
| `call_initiate` | `{ calleeId, callType, conversationId? }` | ack `Call`; sends `call_incoming` to callee |
| `call_accept` | `{ callId }` | ack `Call`; sends `call_accepted` + `call_join_room` to caller |
| `call_reject` | `{ callId }` | ack `Call`; sends `call_rejected` to caller |
| `call_end` | `{ callId }` | ack `Call`; sends `call_ended` to both parties |

**Incoming events** (listen on your socket):

| Event | Payload |
|---|---|
| `call_incoming` | `{ call, caller: { id, username } }` |
| `call_accepted` | `{ call }` |
| `call_rejected` | `{ call }` |
| `call_ended` | `{ call }` |
| `call_join_room` | `{ callId }` — signal to join WebRTC session |

---

### WebRTC Signaling

All events relay to `user:<targetUserId>` room.

| Emit | Payload |
|---|---|
| `webrtc_offer` | `{ callId, targetUserId, sdp: RTCSessionDescriptionInit }` |
| `webrtc_answer` | `{ callId, targetUserId, sdp: RTCSessionDescriptionInit }` |
| `webrtc_ice_candidate` | `{ callId, targetUserId, candidate: RTCIceCandidateInit }` |

**Received as** (same event names, plus `fromUserId`):
```json
{ "callId": "...", "sdp": { ... }, "fromUserId": "..." }
```

---

## Frontend Usage (Expo)

### Connect the socket

```ts
import { socketService } from '@/services/socket.service';

// On app load / after login
await socketService.connect();
```

### Send a direct message

```ts
// Via WebSocket (real-time, preferred in chat screen)
const msg = await socketService.sendMessage(conversationId, 'Hello!');

// Or via REST
import { chatService } from '@/services/chat.service';
const msg = await chatService.sendMessage(conversationId, 'Hello!');
```

### Listen for incoming messages

```ts
useEffect(() => {
  const unsub = socketService.onNewMessage(({ conversationId, message }) => {
    // update local state
  });
  return unsub; // cleanup on unmount
}, []);
```

### Incoming call handling

```ts
useEffect(() => {
  const unsub = socketService.onCallIncoming(({ call, caller }) => {
    // show incoming call UI
  });
  return unsub;
}, []);
```

### Typing indicators

```ts
// user starts typing
socketService.typingStart(conversationId);

// user stops
socketService.typingStop(conversationId);

// listen
const unsub = socketService.onTyping(({ userId, username, typing }) => { ... });
```

---

## Environment Variables

```env
# Backend (.env)
PORT=3000
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=your_password
DB_NAME=coffee_db
JWT_SECRET=your_jwt_secret

# Frontend (.env)
EXPO_PUBLIC_API_URL=http://localhost:3000
```
