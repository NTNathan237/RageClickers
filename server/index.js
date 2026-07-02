const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
require('dotenv').config();

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const PORT = process.env.PORT || 3000;
const confessionRoutes = require('./routes/confessions');
const adminRoutes = require('./routes/admin');
const { count } = require('console');

 
// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));

// Attach io to request for use in routes
app.use((req, res, next) => {
  req.io = io;
  next(); 
});
 
// Routes
app.use('/', confessionRoutes);
app.use('/api/admin', adminRoutes);
 
// Socket.io connection 
io.on('connection', (socket) => { 
  console.log('Client connected');
  
  socket.on('disconnect', () => {
    console.log('Client disconnected');
  });
});


server.listen(PORT, () => {
  console.log(`RageClick server running on port ${PORT}`);
});
