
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
