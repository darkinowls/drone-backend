import WebSocket from 'ws';
import {MAVLinkReceiver} from './mavlink';

const PORT = 8080;
const wss = new WebSocket.Server({port: PORT});
console.log(`WebSocket server started on ws://localhost:${PORT}`);

const mavlinkReceiver = new MAVLinkReceiver(14550);

mavlinkReceiver.on('update', (data) => {
    const payload = JSON.stringify(data);
    wss.clients.forEach(client => {
        if (client.readyState === WebSocket.OPEN) {
            client.send(payload);
        }
    });
});

// mavlinkReceiver.move(1000, 200, 110)
