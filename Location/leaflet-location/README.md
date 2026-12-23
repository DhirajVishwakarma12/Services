# Real-Time Location Tracking

A real-time location tracking web application built with **Node.js**, **Express**, **EJS**, **Socket.IO**, and **Leaflet.js**.

The browser requests the user's location through the Geolocation API. When the location changes, the client sends latitude and longitude to the Express server through Socket.IO. The server broadcasts the location to connected clients, and Leaflet displays or updates a marker on the map.

## Features

- Live browser location updates using `navigator.geolocation.watchPosition()`.
- Real-time, bidirectional communication using Socket.IO.
- Interactive map rendered with Leaflet.js.
- OpenStreetMap tiles for the map background.
- A separate marker for each connected socket client.
- Marker updates when a client sends a new location.
- Disconnect event intended to remove a disconnected client's marker.

## Technologies

| Technology | Purpose |
| --- | --- |
| Node.js | JavaScript runtime |
| Express 5 | HTTP server and routing |
| EJS | Server-side page rendering |
| Socket.IO 4 | Real-time communication |
| Leaflet 1.9 | Interactive map |
| OpenStreetMap | Map tile provider |
| HTML and CSS | Page structure and styling |
| Browser Geolocation API | Reads the browser's location after permission is granted |

## Project Structure

```text
location/
├── public/
│   ├── css/
│   │   └── Style.css
│   └── js/
│       └── script.js
├── views/
│   └── index.ejs
├── package.json
├── package-lock.json
├── server.js
└── README.md
```

## Requirements

- Node.js 18 or later.
- npm.
- A modern browser with Geolocation API support.
- Internet access for the Leaflet and Socket.IO CDN files and OpenStreetMap tiles.

Location access is generally available on `localhost` during development and on websites served over HTTPS. Browsers normally block geolocation on an ordinary, non-secure HTTP website.

## Installation and Setup

1. Open a terminal in the project directory (`location`).
2. Install the project dependencies:

   ```bash
   npm install
   ```

3. Start the server:

   ```bash
   node server.js
   ```

   The current `package.json` does not define `start` or `dev` scripts, so use `node server.js` unless you add those scripts.

4. Open the application:

   ```text
   http://localhost:3000
   ```

The server uses port `3000` by default. If the `PORT` environment variable is set, the server uses that port instead.

## How It Works

### 1. Start the Express server

`server.js` creates an HTTP server using Express and attaches Socket.IO to that same server. It configures EJS as the view engine and serves static files from the `public` directory.

The `/` route renders `views/index.ejs`.

### 2. Load the map

The EJS page loads:

- Leaflet CSS and JavaScript from a CDN.
- Socket.IO client JavaScript from a CDN.
- The project's `/css/Style.css` stylesheet.
- The project's `/js/script.js` client-side code.

The map is rendered inside the HTML element with the ID `map`.

### 3. Request and watch browser location

The client calls:

```js
navigator.geolocation.watchPosition(...)
```

When the browser provides a location update, the client reads `latitude` and `longitude` from `position.coords` and emits the `send-location` Socket.IO event.

The current watch options request high accuracy, use a 3-second timeout, and set `maximumAge` to `0`.

The browser asks the user for location permission. If permission is denied or location retrieval fails, the error is logged in the browser console.

### 4. Send the location to the server

The client sends this event:

**Event:** `send-location`

**Payload:**

```json
{
  "latitude": 19.0760,
  "longitude": 72.8777
}
```

The values above are only an example payload; actual coordinates come from the browser.

### 5. Broadcast locations to connected clients

When the server receives `send-location`, it broadcasts `receive-location` to all connected Socket.IO clients.

The server adds the sender's socket ID to the payload:

```json
{
  "id": "socket-client-id",
  "latitude": 19.0760,
  "longitude": 72.8777
}
```

Each connected browser listens for `receive-location`.

### 6. Create or update map markers

The client keeps a `markers` object indexed by socket ID.

- If a marker for the socket ID already exists, its position is updated using `setLatLng()`.
- If no marker exists, a new Leaflet marker is created and added to the map.
- The map view is moved to the latest received coordinates.

This lets the map show the latest reported position of connected clients.

## Socket.IO Events

| Event | Direction | Purpose |
| --- | --- | --- |
| `send-location` | Browser → Server | Sends the browser's latitude and longitude. |
| `receive-location` | Server → Connected browsers | Broadcasts a client's socket ID and coordinates. |
| `user-disconnect` | Server → Connected browsers | Intended to notify clients that a socket has disconnected so its marker can be removed. |

## Important Implementation Note

The current disconnect handler in `server.js` is:

```js
io.emit("user-disconnect", function () {
  socket.id;
});
```

This passes a function instead of the socket ID. Socket.IO event data should be serializable, so the disconnect notification will not work as intended.

Replace it with:

```js
socket.on("disconnect", function () {
  io.emit("user-disconnect", socket.id);
  console.log("User disconnected:", socket.id);
});
```

The client already listens for `user-disconnect` and removes the marker associated with the received socket ID.

## Current Project Limitations

- The map initially starts at `[0, 0]` until a location event is received.
- The current server broadcasts every received location to every connected client. It does not use rooms or user-specific tracking sessions.
- Socket IDs are temporary connection identifiers, not permanent user identities.
- The project does not currently include authentication, authorization, location history, database storage, or a route/distance calculation service.
- The application displays reported positions; it does not currently calculate the shortest route, road distance, or travel time.
- The disconnect handler needs the correction described above for marker cleanup to work.

## Troubleshooting

### The browser does not show a location

- Allow location permission for the website in the browser.
- Use `http://localhost:3000` during local development or deploy over HTTPS.
- Check that the device's location service is enabled.
- Check the browser console for Geolocation errors.

### The map is blank

- Confirm that the Leaflet CSS and JavaScript CDN resources load.
- Check the browser console and network panel for blocked CDN or tile requests.
- Confirm that the map container has a non-zero height. The current stylesheet sets `#map` to `height: 100%` and `width: 100%`, while `html` and `body` are also set to full height.

### Other users' markers do not appear

- Confirm that the Socket.IO connection is established.
- Check that the browser emits `send-location`.
- Check that the server receives the event and broadcasts `receive-location`.
- Open the application in another browser or device and grant location permission there.

### A disconnected marker remains on the map

Apply the disconnect handler correction shown in the **Important Implementation Note** section.

## Security and Privacy

- Browser location is sensitive information. Request it only when needed and explain why the application needs it.
- Do not assume that a socket connection represents an authenticated or trusted user.
- Before using this project beyond local testing, add authentication and authorization and restrict which clients can receive location updates.
- Use HTTPS in production.
- Avoid logging or retaining precise location data unless it is necessary and users have been informed.

## License

No project-specific license is currently declared in `package.json`. Add a license file and update the package metadata if you intend to distribute the project.


---

# Complete Project Source Code

The following sections contain the source files from the supplied ZIP archive. The code is reproduced as it exists in that archive; it has not been silently modified.


## `server.js`

```javascript

const express = require("express");
const http = require("http");
const socketio = require("socket.io");
const path = require("path");

const app = express();
const server = http.createServer(app);
const io = socketio(server);

const PORT = process.env.PORT || 3000;

// EJS configuration
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// Static files configuration
app.use(express.static(path.join(__dirname, "public")));

// Socket.IO connection
io.on("connection", function (socket) {
    console.log("User connected:", socket.id);

     socket.on("send-location", (data) => {
        console.log("User Location:", data);

        // Send location to all connected clients
        io.emit("receive-location", {
            id: socket.id,
            ...data
        });
    });

    socket.on("disconnect", function () {
        io.emit("user-disconnect",function(){
            socket.id
        })
        console.log("User disconnected:", socket.id);
    });
});

// Home route
app.get("/", (req, res) => {
    res.render("index");
});

// Start server
server.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
```

## `public/js/script.js`

```javascript

const socket = io();

if (navigator.geolocation) {

    navigator.geolocation.watchPosition(
        (position) => {

            const { latitude, longitude } = position.coords;

            socket.emit("send-location", {
                latitude,
                longitude
            });

        },

        (error) => {
            console.log("Geolocation Error:", error);
        },

        {
            enableHighAccuracy: true,
            timeout: 3000,
            maximumAge: 0
        }
    );

} else {
    console.log("Geolocation is not supported by this browser.");
}

const map = L.map("map").setView([0,0], 16);

// OpenStreetMap tiles
L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "&copy; TXO Ltd"
}).addTo(map);


const markers ={};

socket.on("receive-location",function(data){
    const {id,latitude,longitude} =data;

    map.setView([latitude,longitude])

    if(markers[id]){
        markers[id].setLatLng([latitude,longitude])
    }else{
        markers[id] = L.marker([latitude,longitude]).addTo(map)
    }
})

socket.on("user-disconnect",function(id){
    if(markers[id]){
        map.removeLayer(markers[id])
        delete markers[id]
    }
})
```

## `public/css/Style.css`

```css
/* CSS snippet */
*{
  margin: 0%;
  padding: 0%;
  box-sizing: border-box;
}
html,body{
  height: 100%;
  font-family: Arial, sans-serif;
}


#map{
    height: 100%;
    width: 100%;
}
```

## `views/index.ejs`

```html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css" integrity="sha512-h9FcoyWjHcOcmEVkxOfTLnmZFWIH0iZhZT1H2TbOq55xssQGEJHEaIm+PgoUaZbRvQTNTluNOEfb1ZRy6D3BOw==" crossorigin="anonymous" referrerpolicy="no-referrer">
    <link rel="stylesheet" href="/css/Style.css">
    <title>Document</title>
</head>
<body>
    <div id="map"></div>
    <script src="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js" integrity="sha512-puJW3E/qXDqYp9IfhAI54BJEaWIfloJ7JWs7OeD5i6ruC9JZL1gERT1wjtwXFlh7CjE7ZJ+/vcRZRkIYIb6p4g==" crossorigin="anonymous" referrerpolicy="no-referrer"></script>
    <script src="https://cdnjs.cloudflare.com/ajax/libs/socket.io/4.8.4/socket.io.min.js" integrity="sha512-xRBIxEU1o+/TCVhv/EL1y/xAdUVdvVQJSXO0zafimQ/Qm6acv4wlfZxqpoXZLO6pa2dROhAEJAXXdI+FAFgnKA==" crossorigin="anonymous" referrerpolicy="no-referrer"></script>
    <script src="/js/script.js"></script>
</body>
</html>
```
