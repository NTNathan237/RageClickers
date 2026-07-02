# RageClick

Anonymous emotional venting platform with real-time updates and admin panel.

## Features

- **Real-time Click Counter**: Global rage counter with Socket.io
- **Confessions System**: Anonymous confession submission with AI moderation (Gemini Flash)
- **Interactive UI**: Cyberpunk-themed interface with animations, particles, and audio feedback
- **Admin Panel**: Dashboard with statistics, charts, and confession management
- **Toast Notifications**: Real-time alerts for new confessions
- **Responsive Design**: Works on desktop and mobile

## Tech Stack

### Backend
- **Node.js** with Express
- **PostgreSQL** database
- **Socket.io** for real-time updates
- **Gemini Flash API** for content moderation

### Frontend
- **Vanilla JavaScript** (no frameworks)
- **HTML5/CSS3** with cyberpunk styling
- **Socket.io Client** for real-time features
- **Canvas API** for admin charts

## Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd RageClick
```

2. Install dependencies:
```bash
npm install
```

3. Configure environment variables:
```bash
cp .env.example .env
```

Edit `.env` with your configuration:
```env
PORT=3000
DB_HOST=localhost
DB_USER=your_db_user
DB_PASSWORD=your_db_password
DB_NAME=ragclick
DB_PORT=5432
GEMINI_API_KEY=your_gemini_api_key
ADMIN_TOKEN=your_admin_token
```

## Database Setup

The database tables are automatically created on first run via the setup function in `server/routes/confessions.js`.

Alternatively, you can manually run the setup SQL:
```bash
psql -h localhost -U your_user -d rageclick -f setup.sql
```

### Tables

- **confessions**: Stores user confessions with timestamps and flagged status
- **click_counter**: Global click counter
- **daily_stats**: Daily statistics for clicks and confessions

## Running the Project

Start the development server:
```bash
npm start
```

The application will be available at:
- Main site: `http://localhost:3000`
- Admin panel: `http://localhost:3000/admin`

## API Routes

### Public Routes

#### `GET /confessions`
Returns the last 50 confessions.

**Response:**
```json
[
  {
    "id": 1,
    "content": "I'm so frustrated today...",
    "created_at": "2026-07-01T12:00:00.000Z",
    "flagged": 0
  }
]
```

#### `POST /confessions`
Submit a new confession (moderated by AI).

**Request:**
```json
{
  "content": "Your confession here"
}
```

**Response:**
```json
{
  "ok": true
}
```

#### `POST /click`
Increment the global click counter.

**Response:**
```json
{
  "ok": true,
  "total": 28467
}
```

### Admin Routes (Requires `x-admin-token` header)

#### `GET /api/admin/stats`
Get platform statistics.

**Response:**
```json
{
  "total_clicks": 28467,
  "total_confessions": 1234,
  "flagged_count": 5,
  "today_clicks": 150,
  "today_confessions": 12,
  "last_7_days": [
    {
      "date": "2026-06-25",
      "clicks": 120,
      "confessions": 8
    }
  ]
}
```

#### `GET /api/admin/confessions?page=1&flagged=0`
Get paginated confessions with optional flag filter.

**Query Parameters:**
- `page`: Page number (default: 1)
- `flagged`: Filter by flagged status (0 = unflagged, 1 = flagged)

**Response:**
```json
{
  "confessions": [...],
  "total": 100,
  "page": 1,
  "pages": 5
}
```

#### `PATCH /api/admin/confessions/:id/flag`
Toggle flagged status of a confession.

**Response:**
```json
{
  "ok": true,
  "flagged": 1
}
```

#### `DELETE /api/admin/confessions/:id`
Delete a confession.

**Response:**
```json
{
  "ok": true
}
```

## Socket.io Events

### Client → Server
- `connection`: Client connects
- `disconnect`: Client disconnects

### Server → Client
- `click_update`: Emitted when global counter updates
  ```javascript
  { total: 28467 }
  ```
- `new_confession`: Emitted when a new confession is submitted
  ```javascript
  {
    id: 1,
    content: "...",
    created_at: "...",
    flagged: 0
  }
  ```

## Admin Panel

Access the admin panel at `/admin` with the password defined in `ADMIN_TOKEN`.

### Features
- **Statistics Dashboard**: View total clicks, confessions, flagged items, and daily stats
- **7-Day Chart**: Visual representation of clicks and confessions over the last week
- **Confession Management**: View, flag, and delete confessions
- **Pagination**: Browse through confessions with 20 items per page
- **Filtering**: View all confessions or only flagged ones

## Project Structure

```
RageClick/
├── public/
│   ├── index.html          # Main page
│   ├── style.css           # Cyberpunk styling
│   ├── app.js              # Frontend logic
│   └── admin/              # Admin panel
│       ├── index.html
│       ├── style.css
│       └── app.js
├── server/
│   ├── index.js            # Server entry point
│   ├── db.js               # PostgreSQL connection
│   ├── routes/
│   │   ├── confessions.js  # Confession & click routes
│   │   └── admin.js        # Admin routes
│   └── services/
│       └── moderation.js   # Gemini Flash moderation
├── setup.sql               # Database schema
├── package.json
└── .env                    # Environment variables
```

## Content Moderation

Confessions are moderated using the Gemini Flash API to filter inappropriate content. The moderation checks for:
- Hate speech
- Self-harm indicators
- Explicit content
- Spam

If content is flagged, users receive a supportive message encouraging them to seek help if needed.

## License

MIT

## Contributing

Contributions are welcome! Please open an issue or submit a pull request.
